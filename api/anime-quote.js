// Frase aleatoria de anime (AnimeChan). Opcional: &anime=... y &character=... para filtrar
export const cache = false // resultado distinto cada vez, no se guarda en caché

export default async function (valor, params = {}) {
  try {
    const url = new URL('https://api.animechan.io/v1/quotes/random')
    if (typeof params.anime === 'string' && params.anime.trim()) url.searchParams.set('anime', params.anime.trim())
    if (typeof params.character === 'string' && params.character.trim()) url.searchParams.set('character', params.character.trim())

    const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) })
    if (r.status === 429) return { status: false, message: 'Se alcanzó el límite del proveedor de frases, intenta en un momento' }
    const json = await r.json()
    const quote = json?.data
    if (!quote?.content) return { status: false, message: 'No se pudo obtener una frase' }

    return { status: true, data: { quote: quote.content, anime: quote.anime?.name ?? null, character: quote.character?.name ?? null } }
  } catch (error) {
    console.error('[anime-quote]', error.message)
    return { status: false, message: 'No se pudo obtener una frase' }
  }
}
