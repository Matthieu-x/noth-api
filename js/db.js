import { createClient } from '@libsql/client'

export const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN
})

let listo = null

// Tablas nuevas (noth_*), no tocan las que ya tienes en Turso:
//  - noth_usuarios: cuentas. El contador diario vive en la misma fila (usos_hoy + dia_uso).
//  - noth_enlaces: enlaces cortos que esconden las URLs originales de terceros (/noth/<token>).
export function iniciarDb() {
  listo ??= (async () => {
    await db.execute(`CREATE TABLE IF NOT EXISTS noth_usuarios (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario    TEXT NOT NULL UNIQUE COLLATE NOCASE,
      correo     TEXT NOT NULL UNIQUE COLLATE NOCASE,
      clave      TEXT NOT NULL,
      verificado INTEGER NOT NULL DEFAULT 0,
      apikey     TEXT NOT NULL UNIQUE,
      plan       TEXT NOT NULL DEFAULT 'gratis',
      usos_hoy   INTEGER NOT NULL DEFAULT 0,
      dia_uso    TEXT NOT NULL DEFAULT '',
      creado     TEXT NOT NULL DEFAULT (datetime('now'))
    )`)
    await db.execute(`CREATE TABLE IF NOT EXISTS noth_enlaces (
      token   TEXT PRIMARY KEY,
      destino TEXT NOT NULL,
      creado  TEXT NOT NULL
    )`)
    // caché de respuestas de los endpoints (para no golpear tanto a los proveedores externos)
    await db.execute(`CREATE TABLE IF NOT EXISTS noth_cache (
      clave  TEXT PRIMARY KEY,
      valor  TEXT NOT NULL,
      expira INTEGER NOT NULL
    )`)
    // migración para bases creadas antes del plan VIP: agrega la columna si todavía no existe
    await db.execute(`ALTER TABLE noth_usuarios ADD COLUMN plan TEXT NOT NULL DEFAULT 'gratis'`).catch((e) => {
      if (!/duplicate column/i.test(e.message)) throw e
    })
  })().catch((e) => {
    listo = null
    throw e
  })
  return listo
}

export async function q(sql, args = []) {
  await iniciarDb()
  return db.execute({ sql, args })
}

// Varias sentencias en una sola ida a Turso: [{ sql, args }, ...]
export async function lote(sentencias) {
  await iniciarDb()
  return db.batch(sentencias, 'write')
}
