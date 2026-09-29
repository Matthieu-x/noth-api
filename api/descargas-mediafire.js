// Archivos de MediaFire
import { urlDeSitio, pedirLista } from '../js/proveedor.js'

export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'

export default async function (url) {
  const enlace = urlDeSitio(url, ['mediafire.com'])
  if (!enlace) return { status: false, message: 'Ingresa un enlace válido de MediaFire' }
  return pedirLista('/download/mediafire', { url: enlace }, { nombre: 'MediaFire', timeout: 30000 })
}
