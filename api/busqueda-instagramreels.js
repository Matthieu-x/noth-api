// Búsqueda de Reels públicos de Instagram. Opcional: &language=en (dos letras)
import { textoValido, pedirLista } from '../js/proveedor.js'

export const prm = 'query'
export const udf = 'lalalisa'

export default async function (query, params = {}) {
  const q = textoValido(query)
  if (!q) return { status: false, message: 'Ingresa lo que quieres buscar (máximo 100 caracteres)' }
  const language = typeof params.language === 'string' && /^[a-z]{2}$/i.test(params.language.trim()) ? params.language.trim().toLowerCase() : 'en'
  return pedirLista('/search/instagramreels', { query: q, language }, {
    nombre: 'Instagram Reels',
    timeout: 60000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36', Accept: 'application/json,text/plain,*/*', 'Accept-Language': language },
    extra: { query: q, language }
  })
}
