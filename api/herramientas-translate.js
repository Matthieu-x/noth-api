// Traduce texto usando el servicio público de Google Translate. &to=es (por defecto), &from=auto
export const prm = 'text'
export const udf = 'Hello, how are you?'

export default async function (text, params = {}) {
  try {
    const valor = typeof text === 'string' ? text.trim() : ''
    if (!valor) return { status: false, message: 'El parámetro text es requerido' }
    if (valor.length > 3000) return { status: false, message: 'El texto es demasiado largo (máximo 3000 caracteres)' }

    const destino = typeof params.to === 'string' && params.to.trim() ? params.to.trim().toLowerCase() : 'es'
    const origen = typeof params.from === 'string' && params.from.trim() ? params.from.trim().toLowerCase() : 'auto'

    const url = new URL('https://translate.googleapis.com/translate_a/single')
    url.searchParams.set('client', 'gtx')
    url.searchParams.set('sl', origen)
    url.searchParams.set('tl', destino)
    url.searchParams.set('dt', 't')
    url.searchParams.set('q', valor)
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) })
    const json = await r.json()

    if (!Array.isArray(json?.[0])) return { status: false, message: 'No se pudo traducir el texto' }
    const traducido = json[0].filter((t) => Array.isArray(t) && typeof t[0] === 'string').map((t) => t[0]).join('')
    if (!traducido) return { status: false, message: 'No se pudo traducir el texto' }

    return { status: true, data: { text: valor, from: typeof json[2] === 'string' && json[2] ? json[2] : origen, to: destino, translated: traducido } }
  } catch (error) {
    console.error('[translate]', error.message)
    return { status: false, message: 'No se pudo contactar el servicio de traducción' }
  }
}
