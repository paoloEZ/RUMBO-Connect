import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { linea, operadores, organizaciones, relojSistema } from '../crm/escenario.js';

const emisor = 'rumbo-laboratorio';
const perfiles = {
  servicio: { audiencia: 'crm-simulado', alcance: 'eventos:entregar' },
  operador: { audiencia: 'connect-laboratorio', alcance: 'voz:operar' },
};
const vidaMs = 15 * 60_000;
const formato = /^lab1\.([A-Za-z0-9_-]{1,1024})\.([A-Za-z0-9_-]{43})$/;

export const generarClave = () => randomBytes(32).toString('base64url');

function perfil(tipo, sujeto) {
  if (tipo === 'servicio' && sujeto.startsWith('connect-')) {
    const organizacion = sujeto.slice('connect-'.length);
    if (organizaciones.includes(organizacion)) {
      return { ...perfiles.servicio, organizacion, linea: organizacion === linea.organizacion ? linea.id : null };
    }
  }
  if (tipo === 'operador' && Object.hasOwn(operadores, sujeto)) {
    return { ...perfiles.operador, ...operadores[sujeto] };
  }
}

export function crearIdentidades({ clave, ahora = relojSistema }) {
  if (typeof clave !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(clave)) {
    throw new Error('LAB_IDENTIDAD_CLAVE debe contener 32 bytes en base64url.');
  }
  const llave = Buffer.from(clave, 'base64url');
  const firmar = (datos) => createHmac('sha256', llave).update(`lab1.${datos}`).digest('base64url');

  return {
    emitir(tipo, sujeto) {
      const atributos = typeof sujeto === 'string' && perfil(tipo, sujeto);
      if (!atributos) throw new Error('Tipo o sujeto fuera del escenario sintético.');
      const inicio = ahora().getTime();
      const { audiencia, alcance, organizacion } = atributos;
      const credencial = { emisor, audiencia, alcance, tipo, sujeto, organizacion, inicio, vence: inicio + vidaMs };
      const datos = Buffer.from(JSON.stringify(credencial)).toString('base64url');
      return `lab1.${datos}.${firmar(datos)}`;
    },
    verificar(cabecera, tipo) {
      const token = /^Bearer +([^ ]+)$/i.exec(cabecera ?? '')?.[1];
      const partes = formato.exec(token ?? '');
      if (!partes) return null;
      const [, datos, firma] = partes;
      if (!timingSafeEqual(Buffer.from(firma), Buffer.from(firmar(datos)))) return null;
      let credencial;
      try {
        credencial = JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'));
      } catch {
        return null;
      }
      if (!credencial || typeof credencial.sujeto !== 'string' || credencial.tipo !== tipo) return null;
      const atributos = perfil(tipo, credencial.sujeto);
      if (!atributos || credencial.emisor !== emisor || credencial.audiencia !== atributos.audiencia ||
          credencial.alcance !== atributos.alcance || credencial.organizacion !== atributos.organizacion) return null;
      const instante = ahora().getTime();
      const { inicio, vence } = credencial;
      if (!Number.isSafeInteger(inicio) || !Number.isSafeInteger(vence) ||
          vence - inicio !== vidaMs || !(inicio <= instante && instante < vence)) return null;
      return { sujeto: credencial.sujeto, ...atributos };
    },
  };
}
