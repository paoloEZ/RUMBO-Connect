import { randomUUID } from 'node:crypto';
import { linea, relojSistema } from '../crm/escenario.js';

const acciones = new Set(['voz.iniciar', 'voz.aceptar']);

function permisoVigente(permiso, instante) {
  if (!permiso || permiso.verificacion !== 'simulada' || permiso.estado !== 'concedido' ||
      !(Date.parse(permiso.observado_en) <= instante)) return false;
  return (permiso.vigencia === 'permanente' && permiso.vence_en === null) ||
    (permiso.vigencia === 'temporal' && instante < Date.parse(permiso.vence_en));
}

export function crearAutorizador({ identidades, concesiones, permisos, auditar, ahora = relojSistema }) {
  return function autorizar({ cabecera, lineaId, accion, destinatarioRef }) {
    const identidad = identidades.verificar(cabecera, 'operador');
    const instante = ahora().getTime();
    const correlacionId = randomUUID();
    const enAmbito = identidad?.organizacion === linea.organizacion && identidad.linea === linea.id && lineaId === linea.id;
    const accionReconocida = acciones.has(accion) ? accion : null;
    const decidir = (codigo, concesionId = null) => {
      auditar({
        tipo: 'operador', identidad, lineaId: enAmbito ? linea.id : null, accion: accionReconocida,
        instante: new Date(instante).toISOString(), correlacionId, codigo,
      });
      return { autorizado: codigo === 'AUTORIZADO', codigo, correlacionId, concesionId };
    };

    if (!identidad) return decidir('NO_AUTENTICADO');
    if (!enAmbito || !accionReconocida) return decidir('NO_AUTORIZADO');
    const concesion = concesiones.find((entrada) =>
      entrada.organizacion === identidad.organizacion && entrada.actor_id === identidad.sujeto &&
      entrada.linea_id === linea.id && entrada.acciones.includes(accion) &&
      entrada.estado === 'activa' && entrada.revocada_en === null &&
      Date.parse(entrada.inicio_en) <= instante && instante < Date.parse(entrada.vence_en));
    if (!concesion) return decidir('CONCESION_NO_VIGENTE');

    if (accion === 'voz.iniciar') {
      const permiso = permisos.find((entrada) => entrada.organizacion === identidad.organizacion &&
        entrada.linea_id === linea.id && entrada.destinatario_ref === destinatarioRef);
      if (!permisoVigente(permiso, instante)) return decidir('PERMISO_META_NO_VIGENTE');
    }
    return decidir('AUTORIZADO', concesion.concesion_id);
  };
}
