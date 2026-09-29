// Descarga de canciones de Apple Music
import { urlDeSitio, pedirDato } from '../js/proveedor.js'

export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'
export const udf = 'https://music.apple.com/us/album/take-on-me-1985-12-mix-2015-remastered/1035047659?i=1035048414'

export default async function (url) {
  const enlace = urlDeSitio(url, ['apple.com'])
  if (!enlace) return { status: false, message: 'Ingresa un enlace válido de Apple Music' }
  return pedirDato('/download/applemusic', { url: enlace }, { nombre: 'Apple Music', timeout: 20000 })
}
