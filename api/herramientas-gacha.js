// Personaje de anime aleatorio (la imagen sale como enlace de Noth)
import { consultar } from '../js/proveedor.js'
import { ocultarEnlaces } from '../js/enlaces.js'

export const cache = false // resultado distinto cada vez, no se guarda en caché

export default async function (valor, params, req) {
  try {
    const json = await consultar('/anime/gacha', {}, { timeout: 20000, headers: { Accept: 'application/json' } })
    const d = json?.data
    if (!json?.status || !d || typeof d !== 'object') return { status: false, message: 'No se pudo obtener el personaje' }
    const enlaces = await ocultarEnlaces([d.image], req)
    return { status: true, data: { ...d, ...('image' in d && { image: enlaces.get(d.image) ?? null }) } }
  } catch (error) {
    console.error('[gacha]', error.message)
    return { status: false, message: 'Error al obtener el personaje' }
  }
}
