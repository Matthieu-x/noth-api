// Búsqueda de canciones en Spotify. Opcional: &limit=10 (de 1 a 30)
import { textoValido, entero, pedirLista } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'Twice'

export default async function (query, params = {}) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }
  return pedirLista('/search/spotify', { q, limit: entero(params.limit, 10, 1, 30) }, { nombre: 'Spotify', timeout: 15000, extra: { query: q } })
}
