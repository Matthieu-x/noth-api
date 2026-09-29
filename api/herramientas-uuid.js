// Genera uno o varios UUID v4 (100% local). &count=1 a 50
import crypto from 'crypto'

export const prm = 'count'
export const udf = '1'
export const cache = false // cada llamada debe dar UUID distintos

export default async function (count) {
  const total = Math.min(Math.max(parseInt(count, 10) || 1, 1), 50)
  return { status: true, data: { count: total, uuids: Array.from({ length: total }, () => crypto.randomUUID()) } }
}
