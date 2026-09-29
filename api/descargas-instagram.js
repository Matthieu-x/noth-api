// Descarga de contenido público de Instagram
import { urlDeSitio, pedirLista } from '../js/proveedor.js'

export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'

export default async function (url) {
  const enlace = urlDeSitio(url, ['instagram.com', 'instagr.am'])
  if (!enlace) return { status: false, message: 'Ingresa un enlace válido de Instagram' }
  return pedirLista('/download/instagram', { url: enlace }, { nombre: 'Instagram', timeout: 30000 })
}
