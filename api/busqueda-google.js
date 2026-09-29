// Búsqueda en Google
import { textoValido, pedirLista } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'Momo Twice'

export default async function (query) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }
  return pedirLista('/search/googlesearch', { query: q }, { nombre: 'Google', timeout: 20000, extra: { query: q } })
}
