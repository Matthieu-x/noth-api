// Búsqueda de packs de stickers en Sticker.ly
export const prm = 'query'
export const udf = 'my melody'

const num = (v) => Number(v) || 0

export default async function (query) {
  try {
    const texto = typeof query === 'string' ? query.trim() : ''
    if (!texto) return { status: false, message: 'Ingresa lo que quieres buscar' }
    if (texto.length > 100) return { status: false, message: 'La búsqueda es muy larga (máximo 100 caracteres)' }

    const r = await fetch(`https://api.delirius.online/search/stickerly?query=${encodeURIComponent(texto)}`, {
      signal: AbortSignal.timeout(30000)
    })
    const json = await r.json()
    if (!json?.status || !Array.isArray(json.data)) {
      return { status: false, message: 'No se pudo buscar en este momento' }
    }

    const data = json.data.map((p) => ({
      name: String(p.name ?? '').trim(),
      author: p.author ?? '',
      sticker_count: num(p.sticker_count),
      view_count: num(p.view_count),
      export_count: num(p.export_count),
      isPaid: Boolean(p.isPaid),
      isAnimated: Boolean(p.isAnimated),
      preview: p.preview ?? '',
      url: p.url ?? ''
    }))
    if (!data.length) return { status: false, message: 'No se encontraron resultados' }
    return { status: true, total: data.length, data }
  } catch (error) {
    console.error('[stickerly]', error.message)
    return { status: false, message: 'Error al buscar los stickers' }
  }
}
