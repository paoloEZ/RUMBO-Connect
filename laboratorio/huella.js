import { createHash } from 'node:crypto';

export function huellaJson(objeto) {
  const normalizado = JSON.stringify(objeto, (_, valor) => {
    if (valor === null || typeof valor !== 'object' || Array.isArray(valor)) return valor;
    return Object.fromEntries(Object.keys(valor).sort().map((clave) => [clave, valor[clave]]));
  });
  return createHash('sha256').update(normalizado).digest('hex');
}
