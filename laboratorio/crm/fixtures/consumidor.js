import { crearIdentidades } from '../../acceso/identidad.js';
import { abrirAlmacen } from '../almacen.js';
import { relojControlable } from '../escenario.js';
import { crearReceptor } from '../receptor.js';

const [ruta, instante, modo] = process.argv.slice(2);
const { ahora } = relojControlable(instante);
const identidades = crearIdentidades({ clave: process.env.LAB_IDENTIDAD_CLAVE, ahora });
const almacen = abrirAlmacen(ruta);
const receptor = crearReceptor({
  identidades,
  ahora,
  almacen: {
    ...almacen,
    recibir(...argumentos) {
      const resultado = almacen.recibir(...argumentos);
      // El almacén real ya confirmó SQLite y el receptor todavía no escribió la respuesta.
      if (modo === 'caer-tras-commit' && resultado.estado === 'aceptado') process.exit(73);
      return resultado;
    },
  },
});

receptor.listen(0, '127.0.0.1', () => process.send({ puerto: receptor.address().port }));
process.on('message', (mensaje) => {
  if (mensaje === 'cerrar') receptor.close(() => {
    almacen.cerrar();
    process.disconnect();
  });
});
