// Codifica o decodifica texto en Base64 (100% local). &action=encode|decode (por defecto encode)
export const prm = 'text'
export const udf = 'Hola Noth'

export default async function (text, params = {}) {
  const valor = typeof text === 'string' ? text : ''
  if (!valor) return { status: false, message: 'El parámetro text es requerido' }
  if (valor.length > 5000) return { status: false, message: 'El texto es demasiado largo (máximo 5000 caracteres)' }

  const accion = String(params.action || 'encode').trim().toLowerCase()
  if (accion === 'decode') {
    try {
      const resultado = Buffer.from(valor, 'base64').toString('utf8')
      if (!resultado) return { status: false, message: 'No se pudo decodificar, verifica que sea Base64 válido' }
      return { status: true, data: { action: 'decode', text: valor, result: resultado } }
    } catch {
      return { status: false, message: 'No se pudo decodificar, verifica que sea Base64 válido' }
    }
  }
  return { status: true, data: { action: 'encode', text: valor, result: Buffer.from(valor, 'utf8').toString('base64') } }
}
