export function prepararAuditoria(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS auditoria_acceso (
      tipo TEXT NOT NULL CHECK (tipo IN ('servicio', 'operador')),
      actor_id TEXT,
      organizacion TEXT,
      linea_id TEXT,
      accion TEXT,
      instante TEXT NOT NULL,
      correlacion_id TEXT NOT NULL,
      codigo TEXT NOT NULL
    ) STRICT;
  `);
  const insertar = db.prepare(`
    INSERT INTO auditoria_acceso (tipo, actor_id, organizacion, linea_id, accion, instante, correlacion_id, codigo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  return ({ tipo, identidad, lineaId, accion, instante, correlacionId, codigo }) => {
    insertar.run(tipo, identidad?.sujeto ?? null, identidad?.organizacion ?? null, lineaId,
      accion, instante, correlacionId, codigo);
  };
}
