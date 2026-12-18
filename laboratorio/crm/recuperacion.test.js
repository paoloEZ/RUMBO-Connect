import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempDisposableSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { crearIdentidades, generarClave } from '../acceso/identidad.js';
import { directorioContratos, leerJson, validador } from '../esquemas.js';
import { relojControlable } from './escenario.js';
import { rutaEventos } from './receptor.js';

const consumidor = new URL('./fixtures/consumidor.js', import.meta.url);
const fin = leerJson(new URL('ejemplos/05-fin.json', directorioContratos));
const instante = '2027-01-01T10:03:00.000Z';
const idempotencia = 'entrega-evt-llamada-00003';

test('X07 · caída del proceso después del COMMIT y antes del acuse conserva el historial al reiniciar', { timeout: 20_000 }, async (t) => {
  const temporal = mkdtempDisposableSync(join(tmpdir(), 'rumbo-recuperacion-'));
  const ruta = join(temporal.path, 'crm.sqlite');
  const clave = generarClave();
  const reloj = relojControlable(instante);
  const identidades = crearIdentidades({ clave, ahora: reloj.ahora });
  const hijos = [];
  t.after(async () => {
    for (const { proceso, salida } of hijos) {
      if (proceso.exitCode === null && proceso.signalCode === null) proceso.kill();
      await salida;
    }
    temporal.remove();
  });

  async function arrancar(modo) {
    const proceso = fork(consumidor, [ruta, reloj.ahora().toISOString(), modo], {
      env: { ...process.env, LAB_IDENTIDAD_CLAVE: clave },
      stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
    });
    const salida = once(proceso, 'exit');
    hijos.push({ proceso, salida });
    const [{ puerto }] = await once(proceso, 'message', { signal: AbortSignal.timeout(5000) });
    return { proceso, salida, puerto };
  }

  function enviar(puerto) {
    return fetch(`http://127.0.0.1:${puerto}${rutaEventos}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${identidades.emitir('servicio', 'connect-org-a')}`,
        'Idempotency-Key': idempotencia,
      },
      body: JSON.stringify(fin),
      signal: AbortSignal.timeout(5000),
    });
  }

  function comprobarEstadoPersistido() {
    const db = new DatabaseSync(ruta, { readOnly: true });
    try {
      assert.equal(db.prepare('SELECT COUNT(*) AS filas FROM eventos').get().filas, 1);
      assert.equal(db.prepare('SELECT COUNT(*) AS filas FROM claves_entrega').get().filas, 1);
      assert.equal(db.prepare('SELECT recibido_en FROM eventos').get().recibido_en, instante);
      assert.deepEqual({ ...db.prepare('SELECT clave, evento_id FROM claves_entrega').get() }, {
        clave: idempotencia, evento_id: fin.evento_id,
      });
      const historial = db.prepare('SELECT * FROM historial').all();
      assert.equal(historial.length, 1);
      assert.equal(historial[0].organizacion, fin.organizacion_id);
      assert.equal(historial[0].llamada_id, fin.agregado_id);
      assert.equal(historial[0].secuencias_pendientes, 1);
      assert.deepEqual(JSON.parse(historial[0].datos), fin.datos);
      assert.equal(db.prepare('SELECT COUNT(*) AS filas FROM ventanas_aplicables_simuladas').get().filas, 0);
    } finally {
      db.close();
    }
  }

  const primera = await arrancar('caer-tras-commit');
  await assert.rejects(enviar(primera.puerto), TypeError);
  assert.deepEqual(await primera.salida, [73, null]);
  comprobarEstadoPersistido();

  reloj.avanzar(1000);
  const reinicio = await arrancar('normal');
  const respuesta = await enviar(reinicio.puerto);
  assert.equal(respuesta.status, 200);
  const acuse = await respuesta.json();
  assert.ok(validador('AcuseEvento')(acuse));
  assert.deepEqual(acuse, { evento_id: fin.evento_id, estado: 'duplicado', recibido_en: instante });
  comprobarEstadoPersistido();
  reinicio.proceso.send('cerrar');
  assert.deepEqual(await reinicio.salida, [0, null]);
});
