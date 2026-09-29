// Búsqueda de pines en Pinterest
export const prm = 'text'
export const udf = 'Twice'

const num = (v) => Number(v) || 0
const limpio = (v) => String(v ?? '').trim()

export default async function (text) {
  try {
    const texto = typeof text === 'string' ? text.trim() : ''
    if (!texto) return { status: false, message: 'Ingresa lo que quieres buscar' }
    if (texto.length > 100) return { status: false, message: 'La búsqueda es muy larga (máximo 100 caracteres)' }

    const r = await fetch(`https://api.delirius.online/search/pinterestv2?text=${encodeURIComponent(texto)}`, {
      signal: AbortSignal.timeout(30000)
    })
    const json = await r.json()
    if (!json?.status || !Array.isArray(json.data)) {
      return { status: false, message: 'No se pudo buscar en este momento' }
    }

    // El servicio devuelve algunos números como texto ("0"): aquí quedan siempre como número
    const data = json.data.map((p) => ({
      id: limpio(p.id),
      title: limpio(p.title),
      name: limpio(p.name),
      username: limpio(p.username),
      profile_image: p.profile_image ?? '',
      followers: num(p.followers),
      description: limpio(p.description),
      likes: num(p.likes),
      created_at: limpio(p.created_at),
      image: p.image ?? ''
    }))
    if (!data.length) return { status: false, message: 'No se encontraron resultados' }
    return { status: true, total: data.length, data }
  } catch (error) {
    console.error('[pinterest]', error.message)
    return { status: false, message: 'Error al buscar en Pinterest' }
  }
}
