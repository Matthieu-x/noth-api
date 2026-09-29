// Búsqueda de videos en YouTube
import { textoValido, pedirLista } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'gato'

export default async function (query) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa un término de búsqueda (máximo 100 caracteres)' }
  return pedirLista('/search/ytsearch', { q }, { nombre: 'YouTube', timeout: 20000, extra: { query: q } })
}
