// Búsqueda de videos de TikTok. Los enlaces de video, avatar y música salen convertidos (/noth/<token>), nunca los originales.
import { ocultarEnlaces } from '../js/enlaces.js'

export const prm = 'query'
export const udf = 'baile'

export default async function (query, params = {}, req) {
  try {
    const texto = typeof query === 'string' ? query.trim() : ''
    if (!texto) return { status: false, message: 'Ingresa lo que quieres buscar' }
    if (texto.length > 100) return { status: false, message: 'La búsqueda es muy larga (máximo 100 caracteres)' }
    if (!process.env.LEMPI_API_KEY) {
      console.error('[tiktok] Falta LEMPI_API_KEY en el .env')
      return { status: false, message: 'Este endpoint no está configurado todavía' }
    }
    const limite = Math.min(Math.max(parseInt(params.limit, 10) || 10, 1), 30)

    const r = await fetch(`https://api.lempi.lat/s/tiktok?q=${encodeURIComponent(texto)}&apikey=${encodeURIComponent(process.env.LEMPI_API_KEY)}`, {
      signal: AbortSignal.timeout(30000)
    })
    const json = await r.json()
    if (!json?.status) {
      console.error('[tiktok] upstream:', json?.error)
      return { status: false, message: 'No se pudo buscar en TikTok en este momento' }
    }
    const videos = (Array.isArray(json.resultados) ? json.resultados : []).filter((v) => v?.id).slice(0, limite)
    if (!videos.length) return { status: false, message: 'No se encontraron resultados' }

    // Todas las URLs de terceros del resultado pasan por Noth (la misma URL da un solo enlace)
    const enlaces = await ocultarEnlaces(videos.flatMap((v) => [v.video, v.autor?.avatar, v.musica?.url]), req)
    const oculto = (u) => enlaces.get(u) ?? null

    const data = videos.map((v) => ({
      id: String(v.id),
      desc: v.titulo || '',
      createTime: v.publicado || null,
      video: {
        duration: Number(v.duracion) || 0,
        ratio: v.calidad || null,
        play: oculto(v.video),
        download: oculto(v.video)
      },
      author: {
        uniqueId: v.autor?.usuario || null,
        nickname: v.autor?.nombre || null,
        avatar: oculto(v.autor?.avatar),
        verified: Boolean(v.autor?.verificado)
      },
      stats: {
        diggCount: Number(v.estadisticas?.likes) || 0,
        shareCount: Number(v.estadisticas?.compartidos) || 0,
        commentCount: Number(v.estadisticas?.comentarios) || 0,
        playCount: Number(v.estadisticas?.vistas) || 0,
        favoriteCount: Number(v.estadisticas?.favoritos) || 0
      },
      music: v.musica ? { title: v.musica.titulo || null, authorName: v.musica.autor || null, playUrl: oculto(v.musica.url) } : null,
      url: v.url || null
    }))
    return { status: true, query: texto, total: data.length, data }
  } catch (error) {
    console.error('[tiktok]', error.message)
    return { status: false, message: 'Error al buscar en TikTok' }
  }
}
