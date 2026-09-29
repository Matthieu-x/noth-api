// Búsqueda de canciones en Apple Music
import { textoValido, pedirLista } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'Twice'

export default async function (query) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }
  return pedirLista('/search/applemusic', { query: q }, { nombre: 'Apple Music', timeout: 15000, extra: { query: q } })
}
