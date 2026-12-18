import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { directorioContratos, leerJson, validador } from '../esquemas.js';
import { abrirAlmacen } from './almacen.js';
import { relojControlable } from './escenario.js';
import { crearReceptor, rutaEventos } from './receptor.js';
import { crearIdentidades, generarClave } from '../acceso/identidad.js';

const fixture = (archivo) => leerJson(new URL(`ejemplos/${archivo}.json`, directorioContratos));
const fin = fixture('05-fin');
const relojInicial = '2027-01-01T10:03:00.000Z';
const clave = 'entrega-evt-llamada-00003';

async function preparar(t) {
  const directorio = mkdtempSync(join(tmpdir(), 'rumbo-crm-'));
  const ruta = join(directorio, 'crm.sqlite');
  const almacen = abrirAlmacen(ruta);
  const reloj = relojControlable(relojInicial);
  const identidades = crearIdentidades({ clave: generarClave(), ahora: reloj.ahora });
  const servidor = crearReceptor({ almacen, identidades, ahora: reloj.ahora });
  t.after(async () => {
    await new Promise((resolver, rechazar) =>
      servidor.close((error) => error ? rechazar(error) : resolver()));
    almacen.cerrar();
    rmSync(directorio, { recursive: true, force: true });
  });
  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const url = `http://127.0.0.1:${servidor.address().port}${rutaEventos}`;

  return {
    reloj,
    emitir: identidades.emitir,
    consultar,
    async enviar(evento, { token = identidades.emitir('servicio', 'connect-org-a'), idempotencia = clave } = {}) {
      const respuesta = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'Idempotency-Key': idempotencia,
          'X-Correlation-ID': 'ensayo-local',
        },
        body: JSON.stringify(evento),
      });
      const cuerpo = await respuesta.json();
      const validar = validador(respuesta.ok ? 'AcuseEvento' : 'Problema');
      assert.ok(validar(cuerpo), JSON.stringify(validar.errors));
      assert.equal(respuesta.headers.get('content-type'), respuesta.ok ? 'application/json' : 'application/problem+json');
      const idAuditoria = respuesta.headers.get('x-correlation-id');
      if (respuesta.ok || respuesta.status === 401 || respuesta.status === 403) {
        assert.match(idAuditoria, /^[0-9a-f-]{36}$/);
        assert.equal(consultar('SELECT 1 FROM auditoria_acceso WHERE correlacion_id = ?', idAuditoria).length, 1);
      }
      return { estado: respuesta.status, cuerpo };
    },
  };

  function consultar(sql, ...parametros) {
    const lectura = new DatabaseSync(ruta, { readOnly: true });
    try {
      return lectura.prepare(sql).all(...parametros);
    } finally {
      lectura.close();
    }
  }
}

test('llamada terminada, historial persistido y ventana separada', async (t) => {
  const lab = await preparar(t);
  assert.deepEqual(await lab.enviar(fin), {
    estado: 202, cuerpo: { evento_id: fin.evento_id, estado: 'aceptado', recibido_en: relojInicial },
  });
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM eventos')[0].filas, 1);
  const [historial] = lab.consultar('SELECT * FROM historial');
  assert.equal(historial.organizacion, 'org-a');
  assert.equal(historial.llamada_id, 'call-a');
  assert.equal(historial.secuencias_pendientes, 1);
  assert.deepEqual(JSON.parse(historial.datos), fin.datos);

  const inicioTardio = {
    ...fin, evento_id: 'evt-llamada-00001', secuencia: 1,
    ocurrido_en: fin.datos.creada_en, emitido_en: fin.datos.creada_en,
    datos: { ...fin.datos, version: 1, estado: 'sonando', conectada_en: null, finalizada_en: null, resultado_tecnico: null },
  };
  assert.equal((await lab.enviar(inicioTardio, { idempotencia: 'entrega-evt-llamada-00001' })).estado, 202);
  assert.deepEqual(lab.consultar('SELECT * FROM historial'), [historial]);

  assert.equal(lab.consultar("SELECT datos FROM proyecciones WHERE tipo LIKE '%ventana_mensajeria%'").length, 0);
  lab.reloj.avanzar(5_000);
  const ventana = fixture('06-ventana');
  const acuse = await lab.enviar(ventana, { idempotencia: 'entrega-evt-ventana-00001' });
  assert.equal(acuse.estado, 202);
  assert.equal(acuse.cuerpo.recibido_en, '2027-01-01T10:03:05.000Z');
  const [proyeccion] = lab.consultar("SELECT datos FROM proyecciones WHERE tipo LIKE '%ventana_mensajeria%'");
  assert.deepEqual(JSON.parse(proyeccion.datos), ventana.datos);
  assert.deepEqual(lab.consultar('SELECT * FROM historial'), [historial]);
});

test('duplicados concurrentes conservan un evento, una fila y el acuse original', async (t) => {
  const lab = await preparar(t);
  const reordenado = Object.fromEntries(Object.entries(fin).reverse());
  const respuestas = await Promise.all([lab.enviar(fin), lab.enviar(reordenado)]);
  assert.deepEqual(respuestas.map(({ estado }) => estado).sort(), [200, 202]);
  lab.reloj.avanzar(60_000);
  const { estado, cuerpo } = await lab.enviar(fin, { idempotencia: 'entrega-misma-intencion' });
  assert.equal(estado, 200);
  assert.deepEqual(cuerpo, { ...fixture('07-duplicado'), recibido_en: relojInicial });

  const mismoId = { ...fin, datos: { ...fin.datos, resultado_tecnico: 'desconocido' } };
  assert.equal((await lab.enviar(mismoId)).cuerpo.codigo, 'EVENTO_REUTILIZADO');
  const otroId = { ...fin, evento_id: 'evt-llamada-00004' };
  assert.equal((await lab.enviar(otroId, { idempotencia: 'entrega-misma-intencion' })).cuerpo.codigo, 'IDEMPOTENCIA_CONFLICTO');
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM conflictos')[0].filas, 2);
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM eventos')[0].filas, 1);
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM historial')[0].filas, 1);
});

test('organización, línea e identidad de operador se verifican antes de escribir o acusar', async (t) => {
  const lab = await preparar(t);
  const orgB = { token: lab.emitir('servicio', 'connect-org-b') };
  const denegado = await lab.enviar(fin, orgB);
  assert.equal(denegado.estado, 403);
  assert.equal((await lab.enviar({ ...fin, organizacion_id: 'org-b' }, orgB)).estado, 403);
  assert.equal((await lab.enviar(fin, { token: lab.emitir('operador', 'agente-a') })).estado, 401);
  assert.equal((await lab.enviar({ ...fin, datos: { ...fin.datos, operador_id: 'agente-b' } })).estado, 403);
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM eventos')[0].filas, 0);
  assert.equal((await lab.enviar(fin)).estado, 202);
  assert.deepEqual(await lab.enviar(fin, orgB), denegado);
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM historial')[0].filas, 1);
});

test('rechaza versión, agregado y tiempos inválidos antes de persistir', async (t) => {
  const lab = await preparar(t);
  assert.equal((await lab.enviar(fixture('09-version-invalida'))).cuerpo.codigo, 'CONTRATO_NO_SOPORTADO');
  assert.equal((await lab.enviar({ ...fin, agregado_id: 'call-x' })).estado, 422);
  const fecha = { ...fin, datos: { ...fin.datos, finalizada_en: fin.datos.creada_en } };
  assert.equal((await lab.enviar(fecha)).estado, 422);
  assert.equal((await lab.enviar(fin, { idempotencia: 'corta' })).estado, 400);
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM eventos')[0].filas, 0);
});

test('el servicio audita y vuelve a validar la vigencia antes de devolver un acuse duplicado', async (t) => {
  const lab = await preparar(t);
  const token = lab.emitir('servicio', 'connect-org-a');
  assert.equal((await lab.enviar(fin, { token })).estado, 202);
  lab.reloj.avanzar(15 * 60_000);
  assert.equal((await lab.enviar(fin, { token })).estado, 401);
  assert.equal((await lab.enviar(fin)).estado, 200);
  const registros = lab.consultar('SELECT actor_id, linea_id, codigo FROM auditoria_acceso ORDER BY rowid');
  assert.deepEqual(registros.map((fila) => ({ ...fila })), [
    { actor_id: 'connect-org-a', linea_id: 'linea-a', codigo: 'AUTORIZADO' },
    { actor_id: null, linea_id: null, codigo: 'NO_AUTENTICADO' },
    { actor_id: 'connect-org-a', linea_id: 'linea-a', codigo: 'AUTORIZADO' },
  ]);
  assert.equal(lab.consultar('SELECT COUNT(*) AS filas FROM historial')[0].filas, 1);
});
