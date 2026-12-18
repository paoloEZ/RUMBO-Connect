import { linea } from '../crm/escenario.js';

export function escenarioAcceso() {
  const comun = {
    organizacion: linea.organizacion, linea_id: linea.id,
    inicio_en: '2027-01-01T10:00:00Z', vence_en: '2027-01-01T10:10:00Z',
    otorgante_id: 'otorgante-a', motivo: 'Ensayo sintético C-003b',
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
      vence_en: '2027-01-01T10:05:00Z', verificacion: 'simulada', version: 1,
    }],
  };
}
