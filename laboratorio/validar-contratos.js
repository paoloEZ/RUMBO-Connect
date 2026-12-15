import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import SwaggerParser from '@apidevtools/swagger-parser';
import { directorioContratos, esquema, leerJson, validador } from './esquemas.js';

let fallos = 0;
async function comprobar(nombre, ejecutar) {
  try {
    const detalle = await ejecutar();
    console.log(`OK ${nombre}${detalle ? ` · ${detalle}` : ''}`);
  } catch (error) {
    fallos++;
    console.error(`ERROR ${nombre} · ${error.message}`);
  }
}

for (const archivo of ['openapi-connect.json', 'openapi-crm-simulado.json']) {
  await comprobar(archivo, async () => {
    const ruta = fileURLToPath(new URL(archivo, directorioContratos));
    assert.match(leerJson(ruta).openapi, /^3\.1\.\d+$/);
    await SwaggerParser.validate(ruta, { resolve: { http: false } });
    return 'OpenAPI 3.1 y referencias resueltas';
  });
}

const definiciones = Object.keys(esquema.$defs);
await comprobar('JSON Schema 2020-12', () => {
  assert.equal(esquema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.ok(definiciones.length > 0);
  for (const nombre of definiciones) assert.equal(typeof validador(nombre), 'function');
  return `${definiciones.length} definiciones compiladas`;
});

const ejemplos = new URL('ejemplos/', directorioContratos);
const indice = leerJson(new URL('indice.json', ejemplos));
await comprobar('índice de fixtures', () => {
  const archivos = readdirSync(ejemplos).filter((nombre) => nombre.endsWith('.json') && nombre !== 'indice.json');
  assert.ok(archivos.length > 0);
  assert.deepEqual(indice.map(({ archivo }) => archivo).sort(), archivos.sort());
});
for (const { archivo, esquema: nombre, valido } of indice) {
  await comprobar(archivo, () => {
    assert.match(archivo, /^[\w-]+\.json$/);
    assert.equal(typeof valido, 'boolean');
    const validar = validador(nombre);
    const resultado = validar(leerJson(new URL(archivo, ejemplos)));
    assert.equal(resultado, valido, `esperado=${valido}, observado=${resultado} · ${ajustarErrores(validar.errors)}`);
    return `${nombre} · ${resultado ? 'válido' : 'inválido esperado'}`;
  });
}
if (fallos) process.exitCode = 1;

function ajustarErrores(errores) {
  return errores?.slice(0, 3).map(({ instancePath, message }) => `${instancePath || '/'} ${message}`).join('; ') ?? '';
}
