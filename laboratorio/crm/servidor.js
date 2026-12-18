import { abrirAlmacen } from './almacen.js';
import { relojControlable } from './escenario.js';
import { crearReceptor } from './receptor.js';
import { crearIdentidades } from '../acceso/identidad.js';

const host = process.env.CRM_HOST ?? '127.0.0.1';
const ruta = process.env.CRM_DB ?? 'datos/crm-simulado.sqlite';
const ahora = process.env.CRM_RELOJ_UTC ? relojControlable(process.env.CRM_RELOJ_UTC).ahora : undefined;
const identidades = crearIdentidades({ clave: process.env.LAB_IDENTIDAD_CLAVE, ahora });
const almacen = abrirAlmacen(ruta);
const receptor = crearReceptor({ almacen, identidades, ahora });
receptor.on('close', () => almacen.cerrar());
receptor.listen(8200, host, () => console.log('CRM simulado escuchando en el puerto 8200.'));
