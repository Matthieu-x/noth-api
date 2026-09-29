// Genera el hash de un texto (100% local). &algorithm=md5|sha1|sha256|sha512 (por defecto sha256), o &all=true para los 4
import crypto from 'crypto'

export const prm = 'text'
export const udf = 'Hola Noth'

const SOPORTADOS = ['md5', 'sha1', 'sha256', 'sha512']

export default async function (text, params = {}) {
  const valor = typeof text === 'string' ? text : ''
  if (!valor) return { status: false, message: 'El parámetro text es requerido' }
  if (valor.length > 5000) return { status: false, message: 'El texto es demasiado largo (máximo 5000 caracteres)' }

  if (String(params.all).toLowerCase() === 'true') {
    const resultado = {}
    for (const algo of SOPORTADOS) resultado[algo] = crypto.createHash(algo).update(valor, 'utf8').digest('hex')
    return { status: true, data: { text: valor, ...resultado } }
  }

  const algoritmo = String(params.algorithm || 'sha256').trim().toLowerCase()
  if (!SOPORTADOS.includes(algoritmo)) return { status: false, message: `Algoritmo no soportado. Usa uno de: ${SOPORTADOS.join(', ')}` }
  return { status: true, data: { text: valor, algorithm: algoritmo, result: crypto.createHash(algoritmo).update(valor, 'utf8').digest('hex') } }
}
