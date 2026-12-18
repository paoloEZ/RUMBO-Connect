import { relojControlable } from '../crm/escenario.js';
import { crearIdentidades, generarClave } from './identidad.js';

const [tipo, sujeto] = process.argv.slice(2);
try {
  if (tipo === 'clave' && sujeto === undefined) {
    console.log(generarClave());
  } else {
    const ahora = process.env.CRM_RELOJ_UTC ? relojControlable(process.env.CRM_RELOJ_UTC).ahora : undefined;
    const identidades = crearIdentidades({ clave: process.env.LAB_IDENTIDAD_CLAVE, ahora });
    console.log(identidades.emitir(tipo, sujeto));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
