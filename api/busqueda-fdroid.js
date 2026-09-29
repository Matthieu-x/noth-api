// Búsqueda de apps de código abierto en F-Droid
import { textoValido } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'firefox'

export default async function (query) {
  try {
    const q = textoValido(query)
    if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }

    const url = new URL('https://search.f-droid.org/api/search_apps')
    url.searchParams.set('q', q)
    const r = await fetch(url, { headers: { 'User-Agent': 'Noth-API/1.0' }, signal: AbortSignal.timeout(15000) })
    const json = await r.json()
    const lista = Array.isArray(json) ? json : json?.results || json?.apps || json?.items || []
    const data = lista
      .map((app) => {
        const pkg = app?.packageName || app?.package || app?.id || app?.appId
        if (!pkg) return null
        return {
          name: app.name || app.title || pkg,
          package: pkg,
          summary: app.summary || app.description || null,
          icon: app.icon || app.iconUrl || null,
          url: app.url || `https://f-droid.org/packages/${pkg}/`
        }
      })
      .filter(Boolean)

    if (!data.length) return { status: false, message: 'No se encontraron resultados' }
    return { status: true, total: data.length, query: q, data }
  } catch (error) {
    console.error('[fdroid]', error.message)
    return { status: false, message: 'No se pudo buscar en F-Droid' }
  }
}
