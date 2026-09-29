// Gif de reacción de anime (solo reacciones SFW). El gif sale como enlace de Noth.
import { consultar } from '../js/proveedor.js'
import { ocultarEnlaces } from '../js/enlaces.js'

export const prm = 'type'
export const udf = 'hug'

const TIPOS = ['angry', 'bite', 'blush', 'bonk', 'bully', 'confy', 'cringe', 'cry', 'cuddle', 'dance', 'eevee', 'fluff', 'handhold', 'happy', 'highfive', 'hug', 'kick']

export const cache = false // resultado distinto cada vez, no se guarda en caché

export default async function (type, params, req) {
  try {
    const tipo = typeof type === 'string' ? type.trim().toLowerCase() : ''
    if (!TIPOS.includes(tipo)) return { status: false, message: 'Tipo de reacción no disponible', available: TIPOS }
    const json = await consultar(`/reactions/${tipo}`, {}, { timeout: 15000 })
    const gif = json?.data?.url
    if (!json?.status || !gif) return { status: false, message: 'No se pudo obtener la reacción' }
    const enlaces = await ocultarEnlaces([gif], req)
    return { status: true, data: { type: tipo, name: json.data.name ?? null, url: enlaces.get(gif) ?? null } }
  } catch (error) {
    console.error('[reacciones]', error.message)
    return { status: false, message: 'Error al obtener la reacción' }
  }
}
