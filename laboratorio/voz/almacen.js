import { prepararAuditoria } from '../acceso/auditoria.js';

export function prepararAlmacenVoz(db) {
  db.exec(`
    PRAGMA busy_timeout = 2000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS llamadas (
      organizacion TEXT NOT NULL,
      id TEXT NOT NULL,
      datos TEXT NOT NULL,
      operador TEXT GENERATED ALWAYS AS (json_extract(datos, '$.operador_id')) VIRTUAL,
      finalizada TEXT GENERATED ALWAYS AS (json_extract(datos, '$.finalizada_en')) VIRTUAL,
      PRIMARY KEY (organizacion, id)
    ) STRICT;
    CREATE UNIQUE INDEX IF NOT EXISTS voz_un_control_activo
      ON llamadas (organizacion, operador) WHERE operador IS NOT NULL AND finalizada IS NULL;
    CREATE TABLE IF NOT EXISTS candidatos (
      organizacion TEXT NOT NULL,
      llamada TEXT NOT NULL,
      actor TEXT NOT NULL,
      PRIMARY KEY (organizacion, llamada, actor),
      FOREIGN KEY (organizacion, llamada) REFERENCES llamadas (organizacion, id)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS comandos_voz (
      organizacion TEXT NOT NULL,
      actor TEXT NOT NULL,
      accion TEXT NOT NULL,
      recurso TEXT NOT NULL,
      clave TEXT NOT NULL,
      huella TEXT NOT NULL,
      respuesta TEXT NOT NULL,
      PRIMARY KEY (organizacion, actor, accion, recurso, clave)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS cierres (
      organizacion TEXT NOT NULL,
      llamada TEXT NOT NULL,
      datos TEXT NOT NULL,
      nota TEXT,
      PRIMARY KEY (organizacion, llamada),
      FOREIGN KEY (organizacion, llamada) REFERENCES llamadas (organizacion, id)
    ) STRICT;
  `);
  const auditarAcceso = prepararAuditoria(db);
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS auditoria_acceso_correlacion ON auditoria_acceso (correlacion_id);
    CREATE TABLE IF NOT EXISTS auditoria_operacion (
      correlacion_id TEXT PRIMARY KEY REFERENCES auditoria_acceso (correlacion_id),
      llamada_id TEXT,
      resultado TEXT NOT NULL,
      estado_http INTEGER NOT NULL,
      permiso_residual INTEGER NOT NULL CHECK (permiso_residual IN (0, 1))
    ) STRICT;
  `);
  const auditarOperacion = db.prepare('INSERT INTO auditoria_operacion VALUES (?, ?, ?, ?, ?)');
  const buscar = db.prepare('SELECT datos FROM llamadas WHERE organizacion = ? AND id = ?');
  const crear = db.prepare('INSERT INTO llamadas (organizacion, id, datos) VALUES (?, ?, ?)');
  const avanzar = db.prepare(`
    UPDATE llamadas SET datos = ?
    WHERE organizacion = ? AND id = ? AND json_extract(datos, '$.version') = ?
  `);
  const candidato = db.prepare('SELECT 1 FROM candidatos WHERE organizacion = ? AND llamada = ? AND actor = ?');
  const agregar = db.prepare('INSERT INTO candidatos VALUES (?, ?, ?)');
  const ofertas = db.prepare(`
    SELECT l.datos FROM llamadas l JOIN candidatos c ON l.organizacion = c.organizacion AND l.id = c.llamada
    WHERE c.organizacion = ? AND c.actor = ? AND json_extract(l.datos, '$.estado') = 'ofrecida'
    ORDER BY l.rowid LIMIT 100
  `);
  const delActor = db.prepare('SELECT datos FROM llamadas WHERE organizacion = ? AND operador = ?');
  const recuperar = db.prepare(`
    SELECT huella, respuesta FROM comandos_voz WHERE organizacion = ? AND actor = ? AND accion = ? AND recurso = ? AND clave = ?
  `);
  const guardar = db.prepare('INSERT INTO comandos_voz VALUES (?, ?, ?, ?, ?, ?, ?)');
  const cerrar = db.prepare('INSERT INTO cierres VALUES (?, ?, ?, ?)');

  return {
    enTransaccion(ejecutar) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const respuesta = ejecutar();
        db.exec('COMMIT');
        return respuesta;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    buscar(organizacion, id) {
      const fila = buscar.get(organizacion, id);
      return fila ? JSON.parse(fila.datos) : null;
    },
    crear: (organizacion, llamada) => crear.run(organizacion, llamada.llamada_id, JSON.stringify(llamada)),
    avanzar(organizacion, llamada, siguiente) {
      if (avanzar.run(JSON.stringify(siguiente), organizacion, llamada.llamada_id, llamada.version).changes !== 1) {
        throw new Error('La versión de llamada cambió dentro de la transacción.');
      }
    },
    esCandidato: (organizacion, id, actor) => Boolean(candidato.get(organizacion, id, actor)),
    ofrecerA: (organizacion, id, actor) => agregar.run(organizacion, id, actor),
    ofertas: (organizacion, actor) => ofertas.all(organizacion, actor).map(({ datos }) => JSON.parse(datos)),
    llamadasDe: (organizacion, actor) => delActor.all(organizacion, actor).map(({ datos }) => JSON.parse(datos)),
    recuperar: (...ambito) => recuperar.get(...ambito),
    guardar: (ambito, huella, respuesta) => guardar.run(...ambito, huella, JSON.stringify(respuesta)),
    cerrar: (organizacion, cierre, nota) => cerrar.run(organizacion, cierre.llamada_id, JSON.stringify(cierre), nota),
    auditar(decision, resultado, id, residual) {
      auditarAcceso(decision);
      auditarOperacion.run(decision.correlacionId, id, resultado.codigo, resultado.estado, Number(Boolean(residual)));
    },
  };
}
