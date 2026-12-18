import { linea } from '../crm/escenario.js';

export function escenarioAcceso(inicio = Date.parse('2027-01-01T10:00:00Z')) {
  const instante = (minutos) => new Date(inicio + minutos * 60_000).toISOString();
  const comun = {
    organizacion: linea.organizacion, linea_id: linea.id,
    inicio_en: instante(0), vence_en: instante(10),
    otorgante_id: 'otorgante-a', motivo: 'Ensayo sintético del laboratorio',
    estado: 'activa', revocada_en: null, version: 1,
  };
  return {
    concesiones: [
      { ...comun, actor_id: 'agente-a', concesion_id: 'perm-a', acciones: ['voz.iniciar', 'voz.aceptar'] },
      { ...comun, actor_id: 'agente-sede', concesion_id: 'perm-sede', acciones: ['voz.aceptar'] },
    ],
    permisos: [{
      organizacion: linea.organizacion, linea_id: linea.id, destinatario_ref: 'dest-a',
      estado: 'concedido', vigencia: 'temporal', observado_en: comun.inicio_en,
      vence_en: instante(5), verificacion: 'simulada', version: 1,
    }],
  };
}
