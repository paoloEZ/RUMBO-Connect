import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

export const directorioContratos = new URL('../contratos/', import.meta.url);
export const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));
export const esquema = leerJson(new URL('esquemas/componentes.schema.json', directorioContratos));
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
ajv.addSchema(esquema);

export function validador(nombre) {
  if (!Object.hasOwn(esquema.$defs, nombre)) throw new Error(`Definición desconocida: ${nombre}`);
  return ajv.getSchema(`${esquema.$id}#/$defs/${nombre}`);
}
