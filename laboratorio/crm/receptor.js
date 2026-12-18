import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { validador } from '../esquemas.js';
import { estadosTerminales, tipoLlamada, tipoVentana } from './almacen.js';
import { linea, operadores, relojSistema } from './escenario.js';

export const rutaEventos = '/v1/integraciones/connect/eventos';
const validarEvento = validador('EventoConnect');
const idValido = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;
const maximoCuerpo = 64 * 1024;

const recursoPorTipo = {
  [tipoLlamada]: 'llamada_id',
  'connect.llamada.cierre_registrado.v1': 'cierre_id',
  'connect.artefacto.actualizado.v1': 'artefacto_id',
};

function enviar(respuesta, estado, cuerpo, tipo = 'application/json') {
  respuesta.writeHead(estado, { 'Content-Type': tipo, 'Cache-Control': 'no-store' });
  respuesta.end(JSON.stringify(cuerpo));
}

async function leerEvento(peticion) {
  const partes = [];
  let bytes = 0;
  for await (const parte of peticion.iterator({ destroyOnReturn: false })) {
    bytes += parte.length;
    if (bytes > maximoCuerpo) throw new Error('Cuerpo demasiado grande');
    partes.push(parte);
  }
  const texto = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes));
  return JSON.parse(texto);
}

function datosCoherentes(evento) {
  const { tipo, agregado_id: agregado, datos } = evento;
  const recurso = recursoPorTipo[tipo];
  if (recurso && agregado !== datos[recurso]) return false;
  if (tipo === tipoLlamada) {
    const creada = Date.parse(datos.creada_en);
    const conectada = Date.parse(datos.conectada_en);
    const finalizada = Date.parse(datos.finalizada_en);
    return (!datos.conectada_en || conectada >= creada) &&
      Boolean(datos.finalizada_en) === estadosTerminales.has(datos.estado) &&
      (!datos.finalizada_en || (finalizada > creada && (!datos.conectada_en || finalizada > conectada)));
  }
  if (tipo === tipoVentana) {
    const provieneDeLlamada = datos.fuente !== 'mensaje_entrante';
    return Boolean(datos.llamada_id) === provieneDeLlamada &&
      (datos.evaluacion !== 'aplicable' || Date.parse(datos.vence_en) > Date.parse(datos.inicio_en));
  }
  return true;
}

function autorizado(identidad, evento) {
  const { organizacion_id: organizacion, datos } = evento;
  if (identidad.organizacion !== organizacion || identidad.linea !== linea.id ||
      linea.organizacion !== organizacion || (datos.linea_id && datos.linea_id !== linea.id)) return false;
  const operador = datos.operador_id ?? datos.actor_id;
  return operador == null || (Object.hasOwn(operadores, operador) &&
    operadores[operador].organizacion === organizacion && operadores[operador].linea === linea.id);
}

export function crearReceptor({ almacen, identidades, ahora = relojSistema }) {
  return createServer(async (peticion, respuesta) => {
    const [cabeceraCorrelacion] = peticion.headersDistinct['x-correlation-id'] ?? [];
    let correlacion = idValido.test(cabeceraCorrelacion ?? '') ? cabeceraCorrelacion : randomUUID();
    const problema = (estado, codigo, mensaje) => {
      peticion.resume();
      enviar(respuesta, estado, { codigo, mensaje, correlacion_id: correlacion }, 'application/problem+json');
    };

    if (peticion.url?.split('?')[0] !== rutaEventos || peticion.method !== 'POST') {
      return problema(404, 'NO_ENCONTRADO', 'Ruta desconocida.');
    }
    let identidad = peticion.headersDistinct.authorization?.length === 1
      ? identidades.verificar(peticion.headers.authorization, 'servicio')
      : null;
    const correlacionAuditoria = randomUUID();
    const auditar = (codigo, lineaId = null) => {
      almacen.auditar({
        tipo: 'servicio', identidad, lineaId, accion: 'eventos:entregar',
        instante: ahora().toISOString(), correlacionId: correlacionAuditoria, codigo,
      });
      respuesta.setHeader('X-Correlation-ID', correlacionAuditoria);
    };
    const denegar = (estado, codigo, mensaje) => {
      try {
        auditar(codigo);
      } catch {
        return problema(503, 'PROVEEDOR_NO_DISPONIBLE', 'Almacenamiento del simulador no disponible.');
      }
      return problema(estado, codigo, mensaje);
    };
    const exigirIdentidad = () => {
      respuesta.setHeader('WWW-Authenticate', 'Bearer');
      return denegar(401, 'NO_AUTENTICADO', 'Identidad de servicio requerida.');
    };
    if (!identidad) return exigirIdentidad();
    const claves = peticion.headersDistinct['idempotency-key'];
    const tipoContenido = peticion.headers['content-type']?.split(';')[0].trim().toLowerCase();
    if (claves?.length !== 1 || claves[0].length < 16 || claves[0].length > 128 ||
        (peticion.headersDistinct['x-correlation-id']?.length ?? 0) > 1 ||
        (cabeceraCorrelacion?.length ?? 0) > 128 || tipoContenido !== 'application/json') {
      return problema(400, 'VALIDACION', 'Cabeceras de entrega inválidas.');
    }

    let evento;
    try {
      evento = await leerEvento(peticion);
    } catch {
      return problema(400, 'VALIDACION', 'Cuerpo JSON inválido o mayor que el límite local.');
    }
    identidad = identidades.verificar(peticion.headers.authorization, 'servicio');
    if (!identidad) return exigirIdentidad();
    if (typeof evento?.organizacion_id === 'string' && evento.organizacion_id !== identidad.organizacion) {
      return denegar(403, 'NO_AUTORIZADO', 'Entrega fuera del ámbito autorizado.');
    }
    if (typeof evento?.version_contrato === 'string' && evento.version_contrato !== '1.0') {
      return problema(422, 'CONTRATO_NO_SOPORTADO', 'Versión del contrato no admitida.');
    }
    if (!validarEvento(evento)) return problema(422, 'VALIDACION', 'El evento no cumple el contrato v1.');
    if (!cabeceraCorrelacion) correlacion = evento.correlacion_id;
    if (!autorizado(identidad, evento)) return denegar(403, 'NO_AUTORIZADO', 'Entrega fuera del ámbito autorizado.');
    if (!datosCoherentes(evento)) return problema(422, 'VALIDACION', 'Los datos del evento son inconsistentes.');

    let resultado;
    try {
      auditar('AUTORIZADO', linea.id);
      resultado = almacen.recibir(evento, claves[0], ahora().toISOString());
    } catch {
      return problema(503, 'PROVEEDOR_NO_DISPONIBLE', 'Almacenamiento del simulador no disponible.');
    }
    if (resultado.codigo) return problema(409, resultado.codigo, 'La entrega entra en conflicto con el estado registrado.');
    enviar(respuesta, resultado.estado === 'duplicado' ? 200 : 202, resultado);
  });
}
