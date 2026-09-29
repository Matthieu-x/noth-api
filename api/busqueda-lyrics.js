// Letra de una canción
import { textoValido, pedirDato } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'Hola Remix'

export default async function (query) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa el nombre de la canción (máximo 100 caracteres)' }
  return pedirDato('/search/lyrics', { query: q }, { nombre: 'la letra', timeout: 15000, extra: { query: q } })
}
