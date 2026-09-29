// Caché de respuestas de los endpoints, guardada en Turso (para que sirva entre instancias del servidor).
// La usa api/router.js automáticamente en cada endpoint, salvo que el endpoint exporte `cache = false`.
import { q } from './db.js'

export const TTL_POR_DEFECTO = 120 // segundos

// Misma categoría + endpoint + parámetros (sin la apikey) → misma clave, sin importar quién pregunte.
export const claveDe = (categoria, endpoint, query) => {
  const partes = Object.entries(query)
    .filter(([k]) => k !== 'apikey')
    .map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : String(v)])
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
  return `${categoria}/${endpoint}?${partes.join('&')}`
}

export async function desdeCache(clave) {
  try {
    const { rows } = await q('SELECT valor FROM noth_cache WHERE clave = ? AND expira > ?', [clave, Date.now()])
    return rows[0] ? JSON.parse(rows[0].valor) : null
  } catch (e) {
    console.error('[cache]', e.message)
    return null
  }
}

export async function guardarCache(clave, valor, ttlSegundos = TTL_POR_DEFECTO) {
  try {
    await q(
      `INSERT INTO noth_cache (clave, valor, expira) VALUES (?, ?, ?)
       ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, expira = excluded.expira`,
      [clave, JSON.stringify(valor), Date.now() + ttlSegundos * 1000]
    )
  } catch (e) {
    console.error('[cache]', e.message)
  }
}
