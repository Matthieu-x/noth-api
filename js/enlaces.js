import crypto from 'crypto'
import { q, lote } from './db.js'
import { SECRET } from './auth.js'

// Convierte URLs de terceros en enlaces propios (https://tu-dominio/noth/<token>) para no mostrar el original en la respuesta.
// El token sale de un HMAC de la URL: la misma URL siempre da el mismo enlace (la tabla no crece con cada búsqueda)
// y nadie puede adivinar tokens de otras URLs.

const esHttp = (v) => {
  try {
    const u = new URL(String(v))
    return (u.protocol === 'http:' || u.protocol === 'https:') && String(v).length <= 2000
  } catch {
    return false
  }
}

const tokenDe = (url) => crypto.createHmac('sha256', SECRET).update('enlace:' + url).digest('base64url').slice(0, 16)

const baseUrl = (req) => (process.env.BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '')

// Recibe una lista de URLs originales y devuelve un Map { original → enlace de Noth }.
// Una URL inválida no entra al Map: quien lo use debe poner null (nunca el original).
export async function ocultarEnlaces(urls, req) {
  const unicas = [...new Set(urls.filter(esHttp))]
  const mapa = new Map()
  if (!unicas.length) return mapa
  const ahora = new Date().toISOString()
  await lote(unicas.map((u) => ({ sql: 'INSERT OR IGNORE INTO noth_enlaces (token, destino, creado) VALUES (?, ?, ?)', args: [tokenDe(u), u, ahora] })))
  const base = baseUrl(req)
  for (const u of unicas) mapa.set(u, `${base}/noth/${tokenDe(u)}`)
  return mapa
}

// GET /noth/:token → redirige al archivo real. Es público: el token hace de identificador.
export async function redirigirEnlace(req, res) {
  try {
    const token = String(req.params.token || '')
    if (!/^[A-Za-z0-9_-]{8,32}$/.test(token)) return res.status(404).send('Enlace no encontrado')
    const { rows } = await q('SELECT destino FROM noth_enlaces WHERE token = ?', [token])
    if (!rows[0]) return res.status(404).send('Enlace no encontrado')
    res.set('Cache-Control', 'no-store')
    res.redirect(302, rows[0].destino)
  } catch (error) {
    console.error('[enlaces]', error.message)
    res.status(500).send('No se pudo abrir el enlace')
  }
}
