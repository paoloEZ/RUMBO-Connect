import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempDisposableSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { escenarioAcceso } from '../acceso/escenario.js';
import { crearIdentidades, generarClave } from '../acceso/identidad.js';
import { abrirAlmacen, tipoLlamada } from '../crm/almacen.js';
import { linea, relojControlable } from '../crm/escenario.js';
import { crearReceptor, rutaEventos } from '../crm/receptor.js';
import { validador } from '../esquemas.js';
import { crearApiVoz } from './api.js';
import { crearMotorVoz } from './motor.js';

const operador = 'agente-a';
const capturaApagada = { audio: false, transcripcion: false };

async function escuchar(servidor) {
  const listo = once(servidor, 'listening');
  servidor.listen(0, '127.0.0.1');
  await listo;
  return `http://127.0.0.1:${servidor.address().port}`;
}

function detener(servidor) {
  return new Promise((resolver, rechazar) => {
    if (!servidor.listening) return resolver();
    servidor.close((error) => error ? rechazar(error) : resolver());
  });
}

async function solicitar(url, token, { cuerpo, clave, estado, esquema }) {
  const cabeceras = { Authorization: `Bearer ${token}` };
  if (cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json';
    cabeceras['Idempotency-Key'] = clave;
  }
  const respuesta = await fetch(url, {
    method: cuerpo === undefined ? 'GET' : 'POST',
    headers: cabeceras,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(5000),
  });
  const resultado = await respuesta.json();
  assert.equal(respuesta.status, estado, `${respuesta.url}: ${JSON.stringify(resultado)}`);
  const validar = validador(esquema);
  assert.ok(validar(resultado), JSON.stringify(validar.errors));
  return resultado;
}

test('X11 SIM · una llamada con captura apagada deja una sola actividad en el CRM simulado', { timeout: 20_000 }, async (t) => {
  const temporal = mkdtempDisposableSync(join(tmpdir(), 'rumbo-x11-'));
  const rutaCrm = join(temporal.path, 'crm.sqlite');
  const reloj = relojControlable('2027-01-01T10:03:00Z');
  const identidades = crearIdentidades({ clave: generarClave(), ahora: reloj.ahora });
  const dbVoz = new DatabaseSync(':memory:');
  const almacenCrm = abrirAlmacen(rutaCrm);
  const motor = crearMotorVoz({
    db: dbVoz, identidades, ...escenarioAcceso(), ahora: reloj.ahora, presentes: new Set([operador]),
  });
  const voz = crearApiVoz(motor);
  const crm = crearReceptor({ almacen: almacenCrm, identidades, ahora: reloj.ahora });
  const lectura = new DatabaseSync(rutaCrm, { readOnly: true });
  t.after(async () => {
    try {
      await Promise.all([detener(voz), detener(crm)]);
    } finally {
      lectura.close();
      almacenCrm.cerrar();
      dbVoz.close();
      temporal.remove();
    }
  });

  const [baseVoz, baseCrm] = await Promise.all([escuchar(voz), escuchar(crm)]);
  const tokenOperador = identidades.emitir('operador', operador);
  const tokenServicio = identidades.emitir('servicio', 'connect-org-a');
  const historial = lectura.prepare('SELECT * FROM historial');
  const entregados = [];

  function entregar(evento, estado) {
    return solicitar(`${baseCrm}${rutaEventos}`, tokenServicio, {
      cuerpo: evento, clave: `entrega-${evento.evento_id}`, estado, esquema: 'AcuseEvento',
    });
  }

  // El ensayo publica instantáneas reales del motor en el contrato v1 sobre el receptor local.
  async function publicar(llamada) {
    assert.deepEqual(llamada.captura, capturaApagada);
    const secuencia = entregados.length + 1;
    const instante = reloj.ahora().toISOString();
    const evento = {
      evento_id: `x11-${llamada.llamada_id}-${secuencia}`,
      tipo: tipoLlamada,
      version_contrato: '1.0',
      origen: 'connect',
      organizacion_id: linea.organizacion,
      agregado_id: llamada.llamada_id,
      secuencia,
      ocurrido_en: instante,
      emitido_en: instante,
      correlacion_id: 'ensayo-x11',
      causacion_id: entregados.at(-1)?.evento_id ?? null,
      datos: llamada,
    };
    const acuse = await entregar(evento, 202);
    assert.deepEqual(acuse, { evento_id: evento.evento_id, estado: 'aceptado', recibido_en: instante });
    entregados.push(evento);
    return evento;
  }

  const ofrecida = motor.ofrecerEntrada();
  const rutaLlamada = `${baseVoz}/v1/llamadas/${ofrecida.llamada_id}`;
  await publicar(ofrecida);
  const aceptada = await solicitar(`${rutaLlamada}/aceptacion`, tokenOperador, {
    cuerpo: { version_esperada: ofrecida.version }, clave: 'aceptacion-ensayo-x11', estado: 202, esquema: 'Llamada',
  });
  assert.equal(aceptada.estado, 'conectando');
  assert.equal(aceptada.operador_id, operador);
  await publicar(aceptada);
  reloj.avanzar(8_000);
  const conectada = motor.confirmarConexion(ofrecida.llamada_id);
  assert.equal(conectada.estado, 'en_curso');
  await publicar(conectada);
  assert.equal(historial.all().length, 0);

  reloj.avanzar(120_000);
  const finalizada = await solicitar(`${rutaLlamada}/finalizacion`, tokenOperador, {
    cuerpo: { version_esperada: conectada.version, motivo: 'operador' },
    clave: 'finalizacion-ensayo-x11', estado: 202, esquema: 'Llamada',
  });
  assert.equal(finalizada.estado, 'finalizada');
  assert.equal(finalizada.resultado_tecnico, 'completada');
  assert.equal(Date.parse(finalizada.finalizada_en) - Date.parse(finalizada.conectada_en), 120_000);
  await publicar(finalizada);
  assert.equal(historial.all().length, 1);

  reloj.avanzar(1_000);
  const cierre = await solicitar(`${rutaLlamada}/cierre`, tokenOperador, {
    cuerpo: { version_esperada: finalizada.version, resultado: 'interesado', proximo_contacto_en: null },
    clave: 'registro-cierre-ensayo-x11', estado: 200, esquema: 'Cierre',
  });
  assert.equal(cierre.resultado, 'interesado');
  assert.equal(cierre.llamada_id, ofrecida.llamada_id);
  const cerrada = await solicitar(rutaLlamada, tokenOperador, { estado: 200, esquema: 'Llamada' });
  assert.equal(cerrada.cierre_estado, 'completado');
  const ultimo = await publicar(cerrada);

  reloj.avanzar(1_000);
  assert.deepEqual(await entregar(ultimo, 200), {
    evento_id: ultimo.evento_id, estado: 'duplicado', recibido_en: ultimo.emitido_en,
  });
  const filas = historial.all();
  assert.equal(filas.length, 1);
  assert.deepEqual({ ...filas[0], datos: JSON.parse(filas[0].datos) }, {
    organizacion: linea.organizacion, llamada_id: ofrecida.llamada_id, datos: cerrada, secuencias_pendientes: 0,
  });
  assert.equal(cerrada.contacto_ref, 'contacto-a');
  const tipos = lectura.prepare('SELECT tipo, COUNT(*) AS cantidad FROM eventos GROUP BY tipo').all();
  assert.deepEqual(tipos.map((fila) => ({ ...fila })), [{ tipo: tipoLlamada, cantidad: 5 }]);
});
