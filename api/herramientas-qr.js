// Generador de código QR (100% local, no depende de ningún proveedor externo)
import QRCode from 'qrcode'

export const prm = 'text'
export const udf = 'https://noth.example.com'

export default async function (text, params = {}) {
  try {
    const valor = typeof text === 'string' ? text.trim() : ''
    if (!valor) return { status: false, message: 'El parámetro text es requerido' }
    if (valor.length > 2000) return { status: false, message: 'El texto es demasiado largo (máximo 2000 caracteres)' }

    const size = Math.min(Math.max(parseInt(params.size, 10) || 300, 64), 1000)
    const dark = /^#[0-9a-f]{6}$/i.test(params.dark || '') ? params.dark : '#000000'
    const light = /^#[0-9a-f]{6}$/i.test(params.light || '') ? params.light : '#ffffff'

    const dataUrl = await QRCode.toDataURL(valor, { type: 'image/png', width: size, margin: 2, errorCorrectionLevel: 'M', color: { dark, light } })
    return { status: true, data: { text: valor, size, image: dataUrl } }
  } catch (error) {
    console.error('[qr]', error.message)
    return { status: false, message: 'No se pudo generar el código QR' }
  }
}
