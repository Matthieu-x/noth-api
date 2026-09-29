// Descarga de videos de Facebook
import { urlDeSitio, consultar } from '../js/proveedor.js'

export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'

export default async function (url) {
  try {
    const enlace = urlDeSitio(url, ['facebook.com', 'fb.watch', 'fb.com'])
    if (!enlace) return { status: false, message: 'Ingresa un enlace válido de Facebook' }
    const json = await consultar('/download/facebook', { url: enlace }, { timeout: 30000 })
    if (!json?.status || !Array.isArray(json.list) || !json.list.length) {
      return { status: false, message: 'No se pudo obtener la descarga de este video' }
    }
    return { status: true, data: { thumb: json.thumb || '', list: json.list } }
  } catch (error) {
    console.error('[facebook]', error.message)
    return { status: false, message: 'Error al procesar la descarga' }
  }
}
