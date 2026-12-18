import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { relojControlable } from '../crm/escenario.js';
import { crearAutorizador } from './autorizacion.js';
import { prepararAuditoria } from './auditoria.js';
import { escenarioAcceso } from './escenario.js';
import { crearIdentidades, generarClave } from './identidad.js';

function preparar(t, inicio = '2027-01-01T10:00:00Z') {
  const reloj = relojControlable(inicio);
  const clave = generarClave();
  const identidades = crearIdentidades({ clave, ahora: reloj.ahora });
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const escenario = escenarioAcceso();
  const autorizar = crearAutorizador({
    identidades, ...escenario, ahora: reloj.ahora, auditar: prepararAuditoria(db),
  });
  return {
    reloj, clave, identidades, escenario,
    operador: (actor = 'agente-a') => `Bearer ${identidades.emitir('operador', actor)}`,
    decidir: (cabecera, opciones) => autorizar({ cabecera, lineaId: 'linea-a', accion: 'voz.aceptar', ...opciones }),
    registros: () => db.prepare('SELECT * FROM auditoria_acceso ORDER BY rowid').all().map((fila) => ({ ...fila })),
  };
}

test('P01 · separa credenciales y comprueba firma, emisor, audiencia, organización, alcance y tiempos', (t) => {
  const lab = preparar(t);
  const token = lab.identidades.emitir('operador', 'agente-a');
  const servicio = lab.identidades.emitir('servicio', 'connect-org-a');
  const [, datos] = token.split('.');
  const original = JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'));
  const cabecera = `Bearer ${token}`;
  assert.equal(lab.identidades.verificar(cabecera, 'operador').sujeto, 'agente-a');
  assert.equal(lab.identidades.verificar(cabecera, 'servicio'), null);
  assert.equal(lab.identidades.verificar(`Bearer ${servicio}`, 'operador'), null);
  assert.equal(lab.identidades.verificar(`Bearer ${token.slice(0, -1)}!`, 'operador'), null);
  assert.equal(crearIdentidades({ clave: generarClave(), ahora: lab.reloj.ahora }).verificar(cabecera, 'operador'), null);
  for (const campo of ['emisor', 'audiencia', 'organizacion', 'alcance', 'sujeto']) {
    const alterado = Buffer.from(JSON.stringify({ ...original, [campo]: 'incompatible' })).toString('base64url');
    const cuerpo = `lab1.${alterado}`;
    const firma = createHmac('sha256', Buffer.from(lab.clave, 'base64url')).update(cuerpo).digest('base64url');
    assert.equal(lab.identidades.verificar(`Bearer ${cuerpo}.${firma}`, 'operador'), null, campo);
  }
  lab.reloj.avanzar(-1);
  assert.equal(lab.identidades.verificar(cabecera, 'operador'), null);
  lab.reloj.avanzar(15 * 60_000);
  assert.ok(lab.identidades.verificar(cabecera, 'operador'));
  lab.reloj.avanzar(1);
  assert.equal(lab.identidades.verificar(cabecera, 'operador'), null);
});

test('P01 · central y sede pueden aceptar; otra organización, línea o acción quedan fuera', (t) => {
  const lab = preparar(t);
  const central = lab.operador();
  const sede = lab.operador('agente-sede');
  assert.equal(lab.decidir(central).concesionId, 'perm-a');
  assert.equal(lab.decidir(sede).concesionId, 'perm-sede');
  assert.equal(lab.decidir(lab.operador('agente-b')).codigo, 'NO_AUTORIZADO');
  assert.equal(lab.decidir(central, { lineaId: 'linea-ajena' }).codigo, 'NO_AUTORIZADO');
  assert.equal(lab.decidir(central, { accion: 'mensajes.enviar' }).codigo, 'NO_AUTORIZADO');
  assert.equal(lab.decidir(sede, { accion: 'voz.iniciar', destinatarioRef: 'dest-a' }).codigo, 'CONCESION_NO_VIGENTE');
  lab.reloj.avanzar(10 * 60_000);
  assert.equal(lab.decidir(central).codigo, 'CONCESION_NO_VIGENTE');
  assert.equal(lab.decidir(sede).codigo, 'CONCESION_NO_VIGENTE');
});

test('P01 · la concesión programada o revocada no habilita nuevas operaciones', (t) => {
  const lab = preparar(t, '2027-01-01T09:59:59Z');
  const token = lab.operador();
  assert.equal(lab.decidir(token).codigo, 'CONCESION_NO_VIGENTE');
  lab.reloj.avanzar(1_000);
  assert.ok(lab.decidir(token).autorizado);
  lab.escenario.concesiones[0].revocada_en = lab.reloj.ahora().toISOString();
  assert.equal(lab.decidir(token).codigo, 'CONCESION_NO_VIGENTE');
});

test('P04 · solo el permiso sintético vigente para ese destinatario, organización y línea habilita la autorización', (t) => {
  const lab = preparar(t);
  const token = lab.operador();
  const solicitud = { accion: 'voz.iniciar', destinatarioRef: 'dest-a' };
  assert.equal(lab.decidir(token, { ...solicitud, destinatarioRef: 'dest-ausente' }).codigo, 'PERMISO_META_NO_VIGENTE');
  assert.ok(lab.decidir(token, solicitud).autorizado);
  const [permiso] = lab.escenario.permisos;
  for (const cambios of [
    { estado: 'denegado' }, { estado: 'revocado' }, { vigencia: 'desconocida' },
    { organizacion: 'org-b' }, { linea_id: 'linea-ajena' }, { verificacion: 'proveedor' },
    { observado_en: '2027-01-01T10:01:00Z' },
  ]) {
    lab.escenario.permisos[0] = { ...permiso, ...cambios };
    assert.equal(lab.decidir(token, solicitud).codigo, 'PERMISO_META_NO_VIGENTE');
  }
  lab.escenario.permisos[0] = permiso;
  lab.reloj.avanzar(5 * 60_000 - 1);
  assert.ok(lab.decidir(token, solicitud).autorizado);
  lab.reloj.avanzar(1);
  assert.equal(lab.decidir(token, solicitud).codigo, 'PERMISO_META_NO_VIGENTE');
  assert.ok(lab.decidir(token).autorizado);
});

test('auditoría · persiste decisiones con correlación interna y omite entradas sin verificar', (t) => {
  const lab = preparar(t);
  const token = lab.operador();
  const permitido = lab.decidir(token);
  const denegado = lab.decidir('Bearer dato-no-verificado', {
    lineaId: 'linea-no-verificada', accion: 'accion-no-verificada', destinatarioRef: 'dest-no-verificado',
  });
  assert.deepEqual(lab.registros(), [
    {
      tipo: 'operador', actor_id: 'agente-a', organizacion: 'org-a', linea_id: 'linea-a',
      accion: 'voz.aceptar', instante: '2027-01-01T10:00:00.000Z',
      correlacion_id: permitido.correlacionId, codigo: 'AUTORIZADO',
    },
    {
      tipo: 'operador', actor_id: null, organizacion: null, linea_id: null, accion: null,
      instante: '2027-01-01T10:00:00.000Z',
      correlacion_id: denegado.correlacionId, codigo: 'NO_AUTENTICADO',
    },
  ]);
});
