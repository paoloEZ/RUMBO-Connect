import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { escenarioAcceso } from '../acceso/escenario.js';
import { crearIdentidades, generarClave } from '../acceso/identidad.js';
import { relojControlable } from '../crm/escenario.js';
import { directorioContratos, leerJson, validador } from '../esquemas.js';
import { crearApiVoz } from './api.js';
import { crearMotorVoz, plazoCierreMs } from './motor.js';

const central = 'agente-a';
const sede = 'agente-sede';
const externo = 'agente-b';
const iniciar = leerJson(new URL('ejemplos/08-salida.json', directorioContratos));
const cierre = { resultado: 'interesado', proximo_contacto_en: null, nota: 'Nota sintética' };
const ofertas = '/v1/operadores/me/ofertas';
const llamadas = '/v1/llamadas';
const ruta = (llamada, comando = '') => `${llamadas}/${llamada.llamada_id}${comando}`;

async function preparar(t, sesiones = [central, sede]) {
  const reloj = relojControlable('2027-01-01T10:03:00Z');
  const identidades = crearIdentidades({ clave: generarClave(), ahora: reloj.ahora });
  const escenario = escenarioAcceso();
  const db = new DatabaseSync(':memory:');
  const presentes = new Set(sesiones);
  const motor = crearMotorVoz({ db, identidades, presentes, ...escenario, ahora: reloj.ahora });
  const api = crearApiVoz(motor);
  t.after(async () => {
    await new Promise((resolver, rechazar) => api.close((error) => error ? rechazar(error) : resolver()));
    db.close();
  });
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  const base = `http://127.0.0.1:${api.address().port}`;
  const token = (actor) => identidades.emitir('operador', actor);
  const aceptar = (llamada, actor, clave = `aceptacion-${actor}`) => enviar(ruta(llamada, '/aceptacion'), {
    actor, clave, cuerpo: { version_esperada: llamada.version },
  });

  async function enviar(path, { actor = central, cuerpo, clave = 'comando-sintetico', bearer = token(actor) } = {}) {
    const respuesta = await fetch(`${base}${path}`, {
      method: cuerpo === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${bearer}`,
        'Idempotency-Key': clave,
        'Content-Type': 'application/json',
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(5000),
    });
    const id = respuesta.headers.get('x-correlation-id');
    assert.match(id, /^[0-9a-f-]{36}$/);
    const resultado = await respuesta.json();
    if (respuesta.ok && path === ofertas) {
      assert.ok(resultado.every(validador('OfertaOperador')));
    } else {
      const esquemaRespuesta = path.endsWith('/cierre') ? 'Cierre' : 'Llamada';
      const validar = validador(respuesta.ok ? esquemaRespuesta : 'Problema');
      assert.ok(validar(resultado), JSON.stringify(validar.errors));
    }
    if (!respuesta.ok) assert.equal(resultado.correlacion_id, id);
    return { estado: respuesta.status, resultado, id };
  }

  // Permite que una aceptación ya esté en vuelo mientras se completa la otra.
  async function aceptarParcial(llamada, actor) {
    const cuerpo = JSON.stringify({ version_esperada: llamada.version });
    const peticion = request(`${base}${ruta(llamada, '/aceptacion')}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token(actor)}`, 'Content-Type': 'application/json',
        'Idempotency-Key': `aceptacion-parcial-${actor}`, 'Content-Length': Buffer.byteLength(cuerpo),
      },
    });
    const respuesta = once(peticion, 'response');
    peticion.setTimeout(5000, () => peticion.destroy(new Error('Aceptación parcial agotó la espera')));
    t.after(() => peticion.destroy());
    await new Promise((resolver, rechazar) => peticion.write(cuerpo.slice(0, 1), (error) => error ? rechazar(error) : resolver()));
    return async () => {
      peticion.end(cuerpo.slice(1));
      const [http] = await respuesta;
      const partes = [];
      for await (const parte of http) partes.push(parte);
      const resultado = JSON.parse(Buffer.concat(partes));
      assert.ok(validador('Problema')(resultado));
      return { estado: http.statusCode, resultado, id: http.headers['x-correlation-id'] };
    };
  }

  return {
    db, motor, reloj, presentes, enviar, aceptar, aceptarParcial,
    auditoria(id) {
      return db.prepare(`
        SELECT a.actor_id, a.codigo AS decision, o.resultado, o.estado_http, o.llamada_id
        FROM auditoria_acceso a JOIN auditoria_operacion o USING (correlacion_id) WHERE a.correlacion_id = ?
      `).get(id);
    },
  };
}

test('X08 · sin sesión de sede solo central recibe la oferta y el externo queda aislado', async (t) => {
  const lab = await preparar(t, [central]);
  const llamada = lab.motor.ofrecerEntrada();
  assert.deepEqual((await lab.enviar(ofertas)).resultado, [{ llamada_id: llamada.llamada_id, linea_id: 'linea-a', version: 1 }]);
  assert.deepEqual((await lab.enviar(ofertas, { actor: sede })).resultado, []);
  assert.equal((await lab.enviar(ofertas, { actor: externo })).estado, 403);
  assert.equal((await lab.aceptar(llamada, sede)).estado, 404);
  const ajeno = await lab.aceptar(llamada, externo);
  assert.equal(ajeno.estado, 403);
  assert.equal(lab.auditoria(ajeno.id).llamada_id, null);
  const lineaAjena = await lab.enviar(llamadas, { cuerpo: { ...iniciar, linea_id: 'linea-ajena' } });
  assert.equal(lineaAjena.estado, 403);
  assert.equal(lab.auditoria(lineaAjena.id).llamada_id, null);
  assert.equal((await lab.enviar(ofertas, { bearer: 'malformado' })).estado, 401);
});

for (const [ganador, perdedor] of [[central, sede], [sede, central]]) {
  test(`X08 · dos solicitudes solapadas, gana ${ganador} y cesan ambas ofertas`, async (t) => {
    const lab = await preparar(t);
    const llamada = lab.motor.ofrecerEntrada();
    const vistas = await Promise.all([central, sede].map((actor) => lab.enviar(ofertas, { actor })));
    for (const vista of vistas) assert.equal(vista.resultado[0].llamada_id, llamada.llamada_id);
    const completar = await lab.aceptarParcial(llamada, perdedor);
    const ganada = await lab.aceptar(llamada, ganador);
    const perdida = await completar();
    assert.equal(ganada.estado, 202);
    assert.equal(ganada.resultado.operador_id, ganador);
    assert.equal(perdida.estado, 409);
    assert.equal(perdida.resultado.codigo, 'LLAMADA_YA_ACEPTADA');
    assert.equal(perdida.resultado.version_actual, 2);
    for (const actor of [central, sede]) assert.deepEqual((await lab.enviar(ofertas, { actor })).resultado, []);
    assert.equal((await lab.enviar(ruta(llamada), { actor: perdedor })).estado, 403);
    assert.equal((await lab.enviar(ruta(llamada), { actor: ganador })).resultado.operador_id, ganador);
    assert.equal(lab.db.prepare('SELECT COUNT(*) AS total FROM llamadas WHERE operador IS NOT NULL').get().total, 1);
    assert.deepEqual({ ...lab.auditoria(ganada.id) }, {
      actor_id: ganador, decision: 'AUTORIZADO', resultado: 'LLAMADA_ASIGNADA', estado_http: 202, llamada_id: llamada.llamada_id,
    });
    assert.deepEqual({ ...lab.auditoria(perdida.id) }, {
      actor_id: perdedor, decision: 'AUTORIZADO', resultado: 'LLAMADA_YA_ACEPTADA', estado_http: 409, llamada_id: llamada.llamada_id,
    });
    const repetida = await lab.aceptar(llamada, ganador);
    assert.deepEqual(repetida.resultado, ganada.resultado);
    assert.equal(lab.auditoria(repetida.id).resultado, 'REPETIDO');
    const conflicto = await lab.aceptar({ ...llamada, version: 2 }, ganador);
    assert.equal(conflicto.resultado.codigo, 'IDEMPOTENCIA_CONFLICTO');
  });
}

test('X08 · vuelve a verificar presencia y vigencia cuando llega el comando completo', async (t) => {
  const lab = await preparar(t);
  const llamada = lab.motor.ofrecerEntrada();
  lab.presentes.delete(sede);
  assert.equal((await lab.aceptar(llamada, sede)).estado, 409);
  lab.presentes.add(sede);
  const completar = await lab.aceptarParcial(llamada, sede);
  lab.reloj.avanzar(7 * 60_000);
  const resultado = await completar();
  assert.equal(resultado.estado, 403);
  assert.equal(resultado.resultado.codigo, 'CONCESION_NO_VIGENTE');
  assert.equal(lab.auditoria(resultado.id).decision, 'CONCESION_NO_VIGENTE');
  assert.equal(lab.db.prepare('SELECT operador FROM llamadas').get().operador, null);
});

test('X08 · al vencer su concesión el titular conserva la llamada y cierra antes del límite', async (t) => {
  const lab = await preparar(t);
  const llamada = lab.motor.ofrecerEntrada();
  assert.equal((await lab.aceptar(llamada, central)).estado, 202);
  const activa = lab.motor.confirmarConexion(llamada.llamada_id);
  lab.reloj.avanzar(7 * 60_000);
  const consulta = await lab.enviar(ruta(activa));
  assert.equal(consulta.resultado.estado, 'en_curso');
  assert.equal(lab.db.prepare('SELECT permiso_residual FROM auditoria_operacion WHERE correlacion_id = ?').get(consulta.id).permiso_residual, 1);
  const nueva = await lab.enviar(llamadas, { cuerpo: iniciar });
  assert.equal(nueva.estado, 403);
  assert.equal(nueva.resultado.codigo, 'CONCESION_NO_VIGENTE');
  const repetida = await lab.aceptar(llamada, central);
  assert.equal(repetida.estado, 403);
  assert.equal(repetida.resultado.codigo, 'CONCESION_NO_VIGENTE');
  const fin = { cuerpo: { version_esperada: activa.version, motivo: 'operador' } };
  assert.equal((await lab.enviar(ruta(activa, '/finalizacion'), { ...fin, actor: sede })).estado, 403);
  const terminada = await lab.enviar(ruta(activa, '/finalizacion'), fin);
  assert.equal(terminada.estado, 202);
  assert.equal(terminada.resultado.estado, 'finalizada');
  lab.reloj.avanzar(plazoCierreMs - 1);
  const registro = await lab.enviar(ruta(activa, '/cierre'), {
    cuerpo: { ...cierre, version_esperada: terminada.resultado.version },
  });
  assert.equal(registro.estado, 200);
  assert.equal(registro.resultado.actor_id, central);
  assert.equal(lab.auditoria(registro.id).resultado, 'CIERRE_REGISTRADO');
  assert.equal(lab.db.prepare('SELECT nota FROM cierres').get().nota, cierre.nota);
});

test('X08 · al alcanzar el límite de cierre registra el vencimiento y bloquea el cierre', async (t) => {
  const lab = await preparar(t);
  const llamada = lab.motor.ofrecerEntrada();
  await lab.aceptar(llamada, sede);
  const activa = lab.motor.confirmarConexion(llamada.llamada_id);
  lab.reloj.avanzar(8 * 60_000);
  const fin = await lab.enviar(ruta(activa, '/finalizacion'), {
    actor: sede, cuerpo: { version_esperada: activa.version, motivo: 'operador' },
  });
  assert.equal(fin.estado, 202);
  lab.reloj.avanzar(plazoCierreMs);
  const tarde = await lab.enviar(ruta(activa, '/cierre'), {
    actor: sede, cuerpo: { ...cierre, version_esperada: fin.resultado.version },
  });
  assert.equal(tarde.estado, 409);
  assert.equal(tarde.resultado.version_actual, fin.resultado.version + 1);
  assert.equal(lab.auditoria(tarde.id).resultado, 'ESTADO_NO_PERMITE');
  assert.equal(lab.db.prepare('SELECT COUNT(*) AS total FROM cierres').get().total, 0);
  assert.equal(JSON.parse(lab.db.prepare('SELECT datos FROM llamadas').get().datos).cierre_estado, 'vencido');
});

test('la salida simulada reserva una llamada solo cuando están vigentes ambos permisos', async (t) => {
  const lab = await preparar(t);
  const sinPermiso = await lab.enviar(llamadas, { cuerpo: { ...iniciar, destinatario_ref: 'dest-ausente' } });
  assert.equal(sinPermiso.resultado.codigo, 'PERMISO_META_NO_VIGENTE');
  const reservada = await lab.enviar(llamadas, { cuerpo: iniciar });
  assert.equal(reservada.estado, 202);
  assert.equal(reservada.resultado.estado, 'reservada');
  assert.equal(reservada.resultado.conectada_en, null);
  const segunda = await lab.enviar(llamadas, { cuerpo: iniciar, clave: 'segunda-intencion' });
  assert.equal(segunda.estado, 409);
  assert.equal(lab.db.prepare('SELECT COUNT(*) AS total FROM llamadas').get().total, 1);
});

test('dos aceptaciones completas en paralelo producen exactamente una asignación y un conflicto', async (t) => {
  const lab = await preparar(t);
  const llamada = lab.motor.ofrecerEntrada();
  const respuestas = await Promise.all([lab.aceptar(llamada, central), lab.aceptar(llamada, sede)]);
  assert.deepEqual(respuestas.map(({ estado }) => estado).sort(), [202, 409]);
  const asignada = respuestas.find(({ estado }) => estado === 202);
  assert.equal(lab.db.prepare('SELECT operador FROM llamadas').get().operador, asignada.resultado.operador_id);
});

test('si falla el registro del resultado se revierte la asignación y la misma intención puede reintentarse', async (t) => {
  const lab = await preparar(t);
  const llamada = lab.motor.ofrecerEntrada();
  lab.db.exec(`
    CREATE TRIGGER fallar_auditoria BEFORE INSERT ON auditoria_operacion
    BEGIN SELECT RAISE(ABORT, 'fallo sintético de persistencia'); END;
  `);
  assert.equal((await lab.aceptar(llamada, central)).estado, 503);
  assert.equal(lab.db.prepare('SELECT operador FROM llamadas').get().operador, null);
  for (const tabla of ['auditoria_acceso', 'auditoria_operacion', 'comandos_voz']) {
    assert.equal(lab.db.prepare(`SELECT COUNT(*) AS total FROM ${tabla}`).get().total, 0);
  }
  lab.db.exec('DROP TRIGGER fallar_auditoria');
  assert.equal((await lab.aceptar(llamada, central)).estado, 202);
});
