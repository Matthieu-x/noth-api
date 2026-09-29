// Genera una contraseña aleatoria (100% local). &length=16, &lowercase=true, &uppercase=true, &numbers=true, &symbols=true
import crypto from 'crypto'

export const prm = 'length'
export const udf = '16'
export const cache = false // cada llamada debe dar una contraseña distinta

const SETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
}
const activo = (v, porDefecto) => (v === undefined ? porDefecto : String(v).toLowerCase() !== 'false' && v !== '0')

export default async function (length, params = {}) {
  const total = Math.min(Math.max(parseInt(length, 10) || 16, 6), 64)
  let pool = ''
  if (activo(params.lowercase, true)) pool += SETS.lowercase
  if (activo(params.uppercase, true)) pool += SETS.uppercase
  if (activo(params.numbers, true)) pool += SETS.numbers
  if (activo(params.symbols, false)) pool += SETS.symbols
  if (!pool) return { status: false, message: 'Activa al menos un tipo de caracter (lowercase, uppercase, numbers o symbols)' }

  let password = ''
  for (let i = 0; i < total; i++) password += pool[crypto.randomInt(0, pool.length)]
  return { status: true, data: { length: total, password } }
}
