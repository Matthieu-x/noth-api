// Búsqueda de canciones en Deezer
import { textoValido, pedirLista } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'Twice'

export default async function (query) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }
  return pedirLista('/search/deezer', { q }, { nombre: 'Deezer', timeout: 20000, extra: { query: q } })
}
