import { randomUUID } from 'node:crypto';
import { linea, relojSistema } from '../crm/escenario.js';

const acciones = new Set(['voz.iniciar', 'voz.aceptar', 'voz.ofertas', 'voz.consultar', 'voz.finalizar', 'voz.cierre']);
const controlesTitular = new Set(['voz.consultar', 'voz.finalizar', 'voz.cierre']);

export const accionDeVoz = (accion) => acciones.has(accion) ? accion : null;
export const enLineaDePrueba = (identidad, lineaId) =>
  identidad?.organizacion === linea.organizacion && identidad.linea === linea.id && lineaId === linea.id;

function permisoVigente(permiso, instante) {
  if (!permiso || permiso.verificacion !== 'simulada' || permiso.estado !== 'concedido' ||
      !(Date.parse(permiso.observado_en) <= instante)) return false;
  return (permiso.vigencia === 'permanente' && permiso.vence_en === null) ||
    (permiso.vigencia === 'temporal' && instante < Date.parse(permiso.vence_en));
}

export function evaluarAcceso({ identidad, lineaId, accion, destinatarioRef, llamada, instante, concesiones, permisos }) {
  if (!identidad) return { codigo: 'NO_AUTENTICADO' };
  if (!enLineaDePrueba(identidad, lineaId) || !accionDeVoz(accion)) return { codigo: 'NO_AUTORIZADO' };
  const propias = concesiones.filter((entrada) =>
    entrada.organizacion === identidad.organizacion && entrada.actor_id === identidad.sujeto &&
    entrada.linea_id === lineaId && entrada.revocada_en === null && entrada.estado !== 'revocada' &&
    Date.parse(entrada.inicio_en) <= instante);
  if (controlesTitular.has(accion)) {
    if (llamada?.operador_id !== identidad.sujeto) return { codigo: 'NO_AUTORIZADO' };
    const original = propias.find((entrada) => entrada.concesion_id === llamada.concesion_id);
    if (!original) return { codigo: 'CONCESION_NO_VIGENTE' };
    return {
      codigo: 'AUTORIZADO', concesionId: original.concesion_id,
      residual: instante >= Date.parse(original.vence_en),
    };
  }

  const requerida = accion === 'voz.ofertas' ? 'voz.aceptar' : accion;
  const concesion = propias.find((entrada) => entrada.acciones.includes(requerida) &&
    entrada.estado === 'activa' && instante < Date.parse(entrada.vence_en));
  if (!concesion) return { codigo: 'CONCESION_NO_VIGENTE' };
  if (accion === 'voz.iniciar') {
    const permiso = permisos.find((entrada) => entrada.organizacion === identidad.organizacion &&
      entrada.linea_id === lineaId && entrada.destinatario_ref === destinatarioRef);
    if (!permisoVigente(permiso, instante)) return { codigo: 'PERMISO_META_NO_VIGENTE' };
  }
  return { codigo: 'AUTORIZADO', concesionId: concesion.concesion_id };
}

export function crearAutorizador({ identidades, concesiones, permisos, auditar, ahora = relojSistema }) {
  return function autorizar({ cabecera, lineaId, accion, destinatarioRef }) {
    const identidad = identidades.verificar(cabecera, 'operador');
    const instante = ahora().getTime();
    const correlacionId = randomUUID();
    const { codigo, concesionId = null } = evaluarAcceso({
      identidad, lineaId, accion, destinatarioRef, instante, concesiones, permisos,
    });
    auditar({
      tipo: 'operador', identidad, lineaId: enLineaDePrueba(identidad, lineaId) ? linea.id : null,
      accion: accionDeVoz(accion), instante: new Date(instante).toISOString(), correlacionId, codigo,
    });
    return { autorizado: codigo === 'AUTORIZADO', codigo, correlacionId, concesionId };
  };
}
