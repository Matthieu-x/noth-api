// Imagen o gif de anime aleatorio (SFW, vía nekos.best). Tipo: waifu, neko, kitsune, husbando, hug, pat, cry...
export const prm = 'type'
export const udf = 'neko'

const TIPOS = [
  'waifu', 'neko', 'kitsune', 'husbando',
  'hug', 'kiss', 'pat', 'cuddle', 'slap', 'tickle', 'poke', 'dance',
  'wave', 'highfive', 'handhold', 'nom', 'bite', 'blush', 'smile',
  'wink', 'happy', 'cry', 'baka', 'punch', 'kick', 'laugh', 'shrug',
  'stare', 'think', 'pout', 'nod', 'bored', 'feed', 'smug'
]

export const cache = false // resultado distinto cada vez, no se guarda en caché

export default async function (type) {
  try {
    const tipo = typeof type === 'string' && type.trim() ? type.trim().toLowerCase() : 'neko'
    if (!TIPOS.includes(tipo)) return { status: false, message: 'Tipo no disponible', available: TIPOS }
    const r = await fetch(`https://nekos.best/api/v2/${tipo}`, {
      headers: { 'User-Agent': 'Noth-API/1.0', Accept: 'application/json' },
      signal: AbortSignal.timeout(15000)
    })
    const item = (await r.json())?.results?.[0]
    if (!item?.url) return { status: false, message: 'No se pudo obtener la imagen, intenta de nuevo' }
    const data = { type: tipo, url: item.url }
    for (const campo of ['anime_name', 'artist_name', 'artist_href', 'source_url']) if (item[campo]) data[campo] = item[campo]
    return { status: true, data }
  } catch (error) {
    console.error('[anime-random]', error.message)
    return { status: false, message: 'No se pudo obtener la imagen, intenta de nuevo' }
  }
}
