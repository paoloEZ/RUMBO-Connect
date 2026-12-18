import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { validador } from '../esquemas.js';
import { enviarJson, idValido, leerCuerpoJson } from '../http.js';

const rutas = [
  ['GET', /^\/v1\/operadores\/me\/ofertas$/, 'voz.ofertas'],
  ['POST', /^\/v1\/llamadas$/, 'voz.iniciar', validador('IniciarLlamada')],
  ['GET', /^\/v1\/llamadas\/([^/]+)$/, 'voz.consultar'],
  ['POST', /^\/v1\/llamadas\/([^/]+)\/aceptacion$/, 'voz.aceptar', validador('ComandoVersion')],
  ['POST', /^\/v1\/llamadas\/([^/]+)\/finalizacion$/, 'voz.finalizar', validador('Finalizar')],
  ['POST', /^\/v1\/llamadas\/([^/]+)\/cierre$/, 'voz.cierre', validador('CierreCreacion')],
];
const mensajes = {
  NO_ENCONTRADO: 'Recurso no disponible.',
  NO_AUTENTICADO: 'Identidad de operador requerida.',
  NO_AUTORIZADO: 'Operación fuera del ámbito autorizado.',
  CONCESION_NO_VIGENTE: 'La concesión requerida no está vigente.',
  PERMISO_META_NO_VIGENTE: 'El permiso simulado del destinatario no está vigente.',
  LLAMADA_YA_ACEPTADA: 'La llamada ya fue aceptada.',
  VERSION_CONFLICTO: 'La versión de llamada cambió.',
  ESTADO_NO_PERMITE: 'El estado actual no habilita la operación.',
  IDEMPOTENCIA_CONFLICTO: 'La clave ya identifica un comando con otros datos.',
  VALIDACION: 'La solicitud no cumple el contrato.',
  PROVEEDOR_NO_DISPONIBLE: 'El laboratorio no pudo registrar la operación.',
};

export function crearApiVoz(motor) {
  return createServer(async (peticion, respuesta) => {
    const problema = (estado, codigo, correlacionId = randomUUID(), version) => {
      peticion.resume();
      respuesta.setHeader('X-Correlation-ID', correlacionId);
      if (estado === 401) respuesta.setHeader('WWW-Authenticate', 'Bearer');
      enviarJson(respuesta, estado, {
        codigo, mensaje: mensajes[codigo], correlacion_id: correlacionId,
        ...(version === undefined ? {} : { version_actual: version }),
      }, 'application/problem+json');
    };
    const ruta = peticion.url?.split('?')[0];
    const seleccion = rutas.find(([metodo, patron]) => peticion.method === metodo && patron.test(ruta));
    if (!seleccion) return problema(404, 'NO_ENCONTRADO');
    const [, patron, accion, validar] = seleccion;
    const referencia = patron.exec(ruta)[1];
    let llamadaId;
    try {
      if (referencia) {
        llamadaId = decodeURIComponent(referencia);
        if (!idValido.test(llamadaId)) return problema(400, 'VALIDACION');
      }
    } catch {
      return problema(400, 'VALIDACION');
    }
    const correlaciones = peticion.headersDistinct['x-correlation-id'] ?? [];
    if (correlaciones.length > 1 || correlaciones[0]?.length > 128) return problema(400, 'VALIDACION');
    let cuerpo;
    let clave;
    if (validar) {
      const claves = peticion.headersDistinct['idempotency-key'] ?? [];
      const tipo = peticion.headers['content-type']?.split(';')[0].trim().toLowerCase();
      if (claves.length !== 1 || claves[0].length < 16 || claves[0].length > 128 || tipo !== 'application/json') {
        return problema(400, 'VALIDACION');
      }
      clave = claves[0];
      try {
        cuerpo = await leerCuerpoJson(peticion);
      } catch {
        return problema(400, 'VALIDACION');
      }
      if (!validar(cuerpo)) return problema(422, 'VALIDACION');
    }
    const cabecera = peticion.headersDistinct.authorization?.length === 1 ? peticion.headers.authorization : undefined;
    let resultado;
    try {
      resultado = motor.operar({ cabecera, accion, llamadaId, cuerpo, clave });
    } catch {
      return problema(503, 'PROVEEDOR_NO_DISPONIBLE');
    }
    if (!resultado.cuerpo) return problema(resultado.estado, resultado.codigo, resultado.correlacionId, resultado.version);
    respuesta.setHeader('X-Correlation-ID', resultado.correlacionId);
    enviarJson(respuesta, resultado.estado, resultado.cuerpo);
  });
}
