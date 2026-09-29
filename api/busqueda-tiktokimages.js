// Búsqueda de publicaciones de fotos en TikTok. Las imágenes y la música salen como enlaces de Noth.
import { textoValido, consultar } from '../js/proveedor.js'
import { ocultarEnlaces } from '../js/enlaces.js'

export const prm = 'query'
export const udf = 'paisajes'

export default async function (query, params, req) {
  try {
    const q = textoValido(query)
    if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }

    const json = await consultar('/search/tiktoksearchimages', { query: q }, { timeout: 20000 })
    const items = Array.isArray(json?.data) ? json.data : []
    if (!json?.status || !items.length) return { status: false, message: 'No se encontraron resultados' }

    const todas = items.flatMap((it) => [...(Array.isArray(it.download) ? it.download : []), it.music])
    const enlaces = await ocultarEnlaces(todas, req)
    const oculto = (u) => (u ? enlaces.get(u) ?? null : null)

    const data = items.map((it) => ({
      id: it.id ?? null,
      title: it.title || '',
      author: it.author ?? null,
      plays: Number(it.plays) || 0,
      likes: Number(it.likes) || 0,
      comments: Number(it.comments) || 0,
      shares: Number(it.shares) || 0,
      music: oculto(it.music),
      images: (Array.isArray(it.download) ? it.download : []).map(oculto).filter(Boolean)
    }))
    return { status: true, total: data.length, query: q, data }
  } catch (error) {
    console.error('[tiktokimages]', error.message)
    return { status: false, message: 'Error al buscar imágenes en TikTok' }
  }
}
