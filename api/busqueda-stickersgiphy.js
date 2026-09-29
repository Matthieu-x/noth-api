// Búsqueda de stickers animados (Giphy)
import { textoValido } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'happy'

export default async function (query) {
  try {
    const q = textoValido(query)
    if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }
    if (!process.env.GIPHY_API_KEY) {
      console.error('[stickersgiphy] Falta GIPHY_API_KEY en el .env')
      return { status: false, message: 'Este endpoint no está configurado todavía' }
    }

    const url = new URL('https://api.giphy.com/v1/stickers/search')
    url.searchParams.set('q', q)
    url.searchParams.set('api_key', process.env.GIPHY_API_KEY)
    url.searchParams.set('limit', '20')
    url.searchParams.set('rating', 'pg-13')
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) })
    const json = await r.json()
    const lista = Array.isArray(json?.data) ? json.data : []
    const data = lista.map((it) => ({ id: it.id, title: it.title || null, image: it.images?.fixed_width?.url || it.images?.original?.url || null }))

    if (!data.length) return { status: false, message: 'No se encontraron resultados' }
    return { status: true, total: data.length, query: q, data }
  } catch (error) {
    console.error('[stickersgiphy]', error.message)
    return { status: false, message: 'No se pudo buscar los stickers' }
  }
}
