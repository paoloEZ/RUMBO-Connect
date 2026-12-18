const maximoCuerpo = 64 * 1024;

export const idValido = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/;

export function enviarJson(respuesta, estado, cuerpo, tipo = 'application/json') {
  respuesta.writeHead(estado, { 'Content-Type': tipo, 'Cache-Control': 'no-store' });
  respuesta.end(JSON.stringify(cuerpo));
}

export async function leerCuerpoJson(peticion) {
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
