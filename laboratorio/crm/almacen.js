import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { prepararAuditoria } from '../acceso/auditoria.js';

export const tipoLlamada = 'connect.llamada.actualizada.v1';
export const tipoVentana = 'connect.ventana_mensajeria.actualizada.v1';
export const estadosTerminales = new Set(['finalizada', 'fallida']);

function huellaEvento(evento) {
  const normalizado = JSON.stringify(evento, (_, valor) =>
    valor !== null && typeof valor === 'object' && !Array.isArray(valor)
      ? Object.fromEntries(Object.entries(valor).sort(([a], [b]) => (a < b ? -1 : Number(a > b))))
      : valor);
  return createHash('sha256').update(normalizado).digest('hex');
}

export function abrirAlmacen(ruta) {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  db.exec(`
    PRAGMA busy_timeout = 2000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS eventos (
      organizacion TEXT NOT NULL,
      origen TEXT NOT NULL,
      evento_id TEXT NOT NULL,
      tipo TEXT NOT NULL,
      agregado TEXT NOT NULL,
      secuencia INTEGER NOT NULL,
      huella TEXT NOT NULL,
      recibido_en TEXT NOT NULL,
      cuerpo TEXT NOT NULL,
      PRIMARY KEY (organizacion, origen, evento_id),
      UNIQUE (organizacion, origen, tipo, agregado, secuencia)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS claves_entrega (
      organizacion TEXT NOT NULL,
      origen TEXT NOT NULL,
      clave TEXT NOT NULL,
      evento_id TEXT NOT NULL,
      PRIMARY KEY (organizacion, origen, clave),
      FOREIGN KEY (organizacion, origen, evento_id)
        REFERENCES eventos (organizacion, origen, evento_id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS proyecciones (
      organizacion TEXT NOT NULL,
      origen TEXT NOT NULL,
      tipo TEXT NOT NULL,
      agregado TEXT NOT NULL,
      secuencia INTEGER NOT NULL,
      datos TEXT NOT NULL,
      PRIMARY KEY (organizacion, origen, tipo, agregado)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS conflictos (
      organizacion TEXT NOT NULL,
      codigo TEXT NOT NULL,
      recibido_en TEXT NOT NULL
    ) STRICT;
    CREATE VIEW IF NOT EXISTS historial AS
      SELECT p.organizacion, p.agregado AS llamada_id, p.datos,
        ((SELECT COUNT(*) FROM eventos e
          WHERE e.organizacion = p.organizacion AND e.origen = p.origen
            AND e.tipo = p.tipo AND e.agregado = p.agregado AND e.secuencia <= p.secuencia
        ) < p.secuencia) AS secuencias_pendientes
      FROM proyecciones p
      WHERE p.tipo = '${tipoLlamada}' AND json_extract(p.datos, '$.estado') IN ('finalizada', 'fallida');
  `);
  const porEvento = db.prepare('SELECT huella, recibido_en FROM eventos WHERE organizacion = ? AND origen = ? AND evento_id = ?');
  const porClave = db.prepare('SELECT evento_id FROM claves_entrega WHERE organizacion = ? AND origen = ? AND clave = ?');
  const porSecuencia = db.prepare('SELECT 1 FROM eventos WHERE organizacion = ? AND origen = ? AND tipo = ? AND agregado = ? AND secuencia = ?');
  const proyeccion = db.prepare('SELECT secuencia, datos FROM proyecciones WHERE organizacion = ? AND origen = ? AND tipo = ? AND agregado = ?');
  const guardarEvento = db.prepare('INSERT INTO eventos VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const guardarClave = db.prepare('INSERT INTO claves_entrega VALUES (?, ?, ?, ?)');
  const conflicto = db.prepare('INSERT INTO conflictos VALUES (?, ?, ?)');
  const proyectar = db.prepare(`
    INSERT INTO proyecciones VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (organizacion, origen, tipo, agregado)
    DO UPDATE SET secuencia = excluded.secuencia, datos = excluded.datos
  `);

  function registrar(evento, clave, recibidoEn) {
    const { organizacion_id: organizacion, origen, evento_id: id, tipo, agregado_id: agregado, secuencia, datos } = evento;
    const flujo = [organizacion, origen, tipo, agregado];
    const previo = porEvento.get(organizacion, origen, id);
    const entrega = porClave.get(organizacion, origen, clave);
    const huella = huellaEvento(evento);
    const rechazar = (codigo) => {
      conflicto.run(organizacion, codigo, recibidoEn);
      return { codigo };
    };

    if (previo && previo.huella !== huella) return rechazar('EVENTO_REUTILIZADO');
    if (entrega && entrega.evento_id !== id) return rechazar('IDEMPOTENCIA_CONFLICTO');
    if (previo) {
      if (!entrega) guardarClave.run(organizacion, origen, clave, id);
      return { evento_id: id, estado: 'duplicado', recibido_en: previo.recibido_en };
    }
    if (porSecuencia.get(...flujo, secuencia)) return rechazar('VERSION_CONFLICTO');

    const actual = proyeccion.get(...flujo);
    if (tipo === tipoLlamada && actual && secuencia > actual.secuencia &&
        estadosTerminales.has(JSON.parse(actual.datos).estado) && !estadosTerminales.has(datos.estado)) {
      return rechazar('ESTADO_NO_PERMITE');
    }

    guardarEvento.run(organizacion, origen, id, tipo, agregado, secuencia, huella, recibidoEn, JSON.stringify(evento));
    guardarClave.run(organizacion, origen, clave, id);
    if (!actual || secuencia > actual.secuencia) proyectar.run(...flujo, secuencia, JSON.stringify(datos));
    return { evento_id: id, estado: 'aceptado', recibido_en: recibidoEn };
  }

  return {
    auditar: prepararAuditoria(db),
    recibir(evento, clave, recibidoEn) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const resultado = registrar(evento, clave, recibidoEn);
        db.exec('COMMIT');
        return resultado;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    cerrar: () => db.close(),
  };
}
