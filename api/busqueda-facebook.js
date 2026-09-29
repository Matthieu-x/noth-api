// Búsqueda de videos públicos de Facebook
import { textoValido, pedirLista } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'gatos graciosos'

export default async function (query) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }
  return pedirLista('/search/facebooksearch', { query: q }, { nombre: 'Facebook', timeout: 20000, extra: { query: q } })
}
