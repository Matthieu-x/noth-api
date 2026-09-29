// Descarga de video de YouTube (mp4). Calidad opcional con &format=360p (por defecto 360p)
export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'
export const udf = 'https://www.youtube.com/watch?v=5M_n2UCe7DQ'

const YOUTUBE = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i
const CALIDAD = /^\d{3,4}p$/

export default async function (url, query = {}) {
  try {
    if (typeof url !== 'string' || !YOUTUBE.test(url)) {
      return { status: false, message: 'Ingresa un enlace válido de YouTube' }
    }
    const format = query.format ?? '360p'
    if (typeof format !== 'string' || !CALIDAD.test(format)) {
      return { status: false, message: 'Formato inválido. Ejemplo: format=360p' }
    }
    const r = await fetch(
      `https://api.delirius.online/download/ytmp4?url=${encodeURIComponent(url)}&format=${format}`,
      { signal: AbortSignal.timeout(45000) }
    )
    const json = await r.json()
    const d = json?.data
    if (!json?.status || !d?.download) {
      return { status: false, message: 'No se pudo obtener el video con esa calidad' }
    }
    return {
      creator: 'Noth',
      status: true,
      data: {
        title: d.title,
        author: d.author,
        channel: d.channel,
        views: d.views,
        likes: d.likes,
        image: d.image,
        format: d.format,
        download: d.download
      }
    }
  } catch (error) {
    console.error('[ytmp4]', error.message)
    return { status: false, message: 'Error al procesar la descarga' }
  }
}
