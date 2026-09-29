// Descarga de canciones de Spotify
import { urlDeSitio, pedirDato } from '../js/proveedor.js'

export const cacheTtl = 300 // descargas pesadas: se guardan un poco más de tiempo en caché

export const prm = 'url'
export const udf = 'https://open.spotify.com/track/4PTG3Z6ehGkBFwjybzWkR8'

export default async function (url) {
  const enlace = urlDeSitio(url, ['spotify.com', 'spotify.link'])
  if (!enlace) return { status: false, message: 'Ingresa un enlace válido de Spotify' }
  return pedirDato('/download/spotifydl', { url: enlace }, { nombre: 'Spotify', timeout: 20000 })
}
