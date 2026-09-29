// Descarga de videos de TikTok por enlace. Los enlaces de descarga salen convertidos (/noth/<token>), nunca los originales.
import { ocultarEnlaces } from '../js/enlaces.js'

export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'
export const udf = 'https://vt.tiktok.com/ZS43DntHW/'

const esTikTok = (v) => {
  try {
    const u = new URL(v)
    return (u.protocol === 'https:' || u.protocol === 'http:') && (u.hostname === 'tiktok.com' || u.hostname.endsWith('.tiktok.com'))
  } catch {
    return false
  }
}

// El servicio manda algunos números como texto con puntos ("3.176.409"): aquí quedan como número
const numero = (v) => {
  const s = String(v ?? '').trim()
  return /^\d+([.,]\d{3})*$/.test(s) ? Number(s.replace(/[.,]/g, '')) : Number(s) || 0
}

export default async function (url, params = {}, req) {
  try {
    if (typeof url !== 'string' || !esTikTok(url.trim())) {
      return { status: false, message: 'Ingresa un enlace válido de TikTok' }
    }
    const r = await fetch(`https://api.delirius.online/download/tiktok?url=${encodeURIComponent(url.trim())}`, {
      signal: AbortSignal.timeout(45000)
    })
    const json = await r.json()
    const d = json?.data
    if (!json?.status || !d) return { status: false, message: 'No se pudo obtener este video de TikTok' }

    const media = Array.isArray(d.meta?.media) ? d.meta.media : []
    const enlaces = await ocultarEnlaces(media.flatMap((m) => [m.org, m.wm, m.hd]), req)
    const oculto = (u) => (u ? enlaces.get(u) ?? null : null)

    return {
      status: true,
      data: {
        id: String(d.id ?? ''),
        region: d.region ?? null,
        title: String(d.title ?? '').trim(),
        duration: numero(d.duration),
        repro: numero(d.repro),
        like: numero(d.like),
        share: numero(d.share),
        comment: numero(d.comment),
        download: numero(d.download),
        published: d.published ?? null,
        author: {
          id: d.author?.id ?? null,
          username: d.author?.username ?? null,
          nickname: d.author?.nickname ?? null
        },
        music: {
          title: d.music?.title ?? null,
          author: d.music?.author ?? null,
          duration: numero(d.music?.duration)
        },
        media: media.map((m) => ({
          type: m.type ?? null,
          size_org: m.size_org ?? null,
          size_wm: m.size_wm ?? null,
          size_hd: m.size_hd ?? null,
          org: oculto(m.org),
          wm: oculto(m.wm),
          hd: oculto(m.hd)
        }))
      }
    }
  } catch (error) {
    console.error('[tiktok-download]', error.message)
    return { status: false, message: 'Error al procesar la descarga' }
  }
}
