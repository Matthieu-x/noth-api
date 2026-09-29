// Pregúntale a RipleAI
import { textoValido, pedirDato } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'Hola, ¿quién eres?'

export const cache = false // respuesta de una IA: se pide siempre en vivo, no se guarda en caché

export default async function (query) {
  const q = textoValido(query, 2000)
  if (!q) return { status: false, message: 'Escribe tu pregunta (máximo 2000 caracteres)' }
  return pedirDato('/ia/ripleai', { query: q }, { nombre: 'RipleAI', timeout: 60000 })
}
