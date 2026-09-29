// Descarga de audio de YouTube (mp3)
export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'
export const udf = 'https://www.youtube.com/watch?v=5M_n2UCe7DQ'

const YOUTUBE = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i

export default async function (url) {
  try {
    if (typeof url !== 'string' || !YOUTUBE.test(url)) {
      return { status: false, message: 'Ingresa un enlace válido de YouTube' }
    }
    const r = await fetch(`https://api.delirius.online/download/ytmp3?url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(45000)
    })
    const json = await r.json()
    const d = json?.data
    if (!json?.status || !d?.download) {
      return { status: false, message: 'No se pudo obtener el audio de este video' }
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
    console.error('[ytmp3]', error.message)
    return { status: false, message: 'Error al procesar la descarga' }
  }
}
