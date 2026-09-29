// Utilidades para los endpoints que consultan al proveedor externo de Noth (validar lo que llega y pedir/ordenar la respuesta)
export const BASE = 'https://api.delirius.online' // proveedor externo que usa Noth por debajo (dominio real del servicio, no se puede renombrar)

// Texto limpio, o null si falta, es muy largo o viene repetido (?a=1&a=2)
export const textoValido = (v, max = 100) => {
  if (typeof v !== 'string') return null
  const t = v.trim()
  return t && t.length <= max ? t : null
}

// Enlace limpio si es http(s) y pertenece a alguno de los dominios (o sus subdominios); si no, null
export const urlDeSitio = (v, dominios) => {
  if (typeof v !== 'string' || v.length > 2000) return null
  try {
    const u = new URL(v.trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    const h = u.hostname.toLowerCase()
    return dominios.some((d) => h === d || h.endsWith('.' + d)) ? v.trim() : null
  } catch {
    return null
  }
}

export const entero = (v, porDefecto, min, max) => Math.min(Math.max(parseInt(v, 10) || porDefecto, min), max)

export async function consultar(ruta, params = {}, { timeout = 30000, headers } = {}) {
  const url = new URL(BASE + ruta)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) })
  return r.json()
}

// Respuesta con lista: { status, total, data: [...] }. `extra` agrega campos (por ejemplo { query }).
export async function pedirLista(ruta, params, { nombre, timeout, headers, extra } = {}) {
  try {
    const json = await consultar(ruta, params, { timeout, headers })
    if (!json?.status || !Array.isArray(json.data)) return { status: false, message: `No se pudo consultar ${nombre} en este momento` }
    if (!json.data.length) return { status: false, message: 'No se encontraron resultados' }
    return { status: true, total: json.data.length, ...extra, data: json.data }
  } catch (error) {
    console.error(`[${nombre}]`, error.message)
    return { status: false, message: `Error al consultar ${nombre}` }
  }
}

// Respuesta con un solo resultado: { status, data }
export async function pedirDato(ruta, params, { nombre, timeout, headers, extra } = {}) {
  try {
    const json = await consultar(ruta, params, { timeout, headers })
    if (!json?.status || !json.data) return { status: false, message: `No se pudo consultar ${nombre} en este momento` }
    return { status: true, ...extra, data: json.data }
  } catch (error) {
    console.error(`[${nombre}]`, error.message)
    return { status: false, message: `Error al consultar ${nombre}` }
  }
}
