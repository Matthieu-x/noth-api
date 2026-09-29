// Video estilo Brat (el resultado sale como enlace de Noth)
import { textoValido, BASE } from '../js/proveedor.js'
import { ocultarEnlaces } from '../js/enlaces.js'

export const prm = 'text'
export const udf = 'Noth API'

export default async function (text, params, req) {
  try {
    const t = textoValido(text, 200)
    if (!t) return { status: false, message: 'Escribe el texto (máximo 200 caracteres)' }
    const original = `${BASE}/canvas/bratvideo?text=${encodeURIComponent(t)}`
    const enlaces = await ocultarEnlaces([original], req)
    return { status: true, data: { text: t, type: 'video', url: enlaces.get(original) ?? null } }
  } catch (error) {
    console.error('[herramientas-bratvideo.js]', error.message)
    return { status: false, message: 'Error al generar el resultado' }
  }
}
