import os from 'os'
import path from 'path'
import fs from 'fs/promises'
import { q } from './db.js'
import { hoy } from './auth.js'

const tiemposCpu = () =>
  os.cpus().reduce((a, c) => {
    a.total += Object.values(c.times).reduce((x, y) => x + y, 0)
    a.libre += c.times.idle
    return a
  }, { total: 0, libre: 0 })

// % de CPU medido en vivo (dos muestras separadas 250 ms)
async function usoCpu() {
  const a = tiemposCpu()
  await new Promise((r) => setTimeout(r, 250))
  const b = tiemposCpu()
  const total = b.total - a.total
  return total > 0 ? Math.min(100, Math.max(0, (1 - (b.libre - a.libre) / total) * 100)) : 0
}

async function disco() {
  try {
    const s = await fs.statfs(path.parse(process.cwd()).root)
    const total = s.blocks * s.bsize
    return { total, usado: total - s.bavail * s.bsize }
  } catch {
    return null
  }
}

// Datos reales desde la base: usuarios verificados y solicitudes que se han hecho hoy
async function contadores() {
  try {
    const u = await q('SELECT COUNT(*) AS n FROM noth_usuarios WHERE verificado = 1')
    const s = await q('SELECT COALESCE(SUM(usos_hoy), 0) AS n FROM noth_usuarios WHERE dia_uso = ?', [hoy()])
    return { usuarios: Number(u.rows[0].n), solicitudesHoy: Number(s.rows[0].n) }
  } catch {
    return { usuarios: null, solicitudesHoy: null }
  }
}

export async function obtenerEstado() {
  const cpus = os.cpus()
  const [cpu, dsk, cuentas] = await Promise.all([usoCpu(), disco(), contadores()])
  return {
    plataforma: `${process.platform === 'win32' ? os.version() : `${os.type()} ${os.release()}`} (${os.arch()})`,
    ramUsada: os.totalmem() - os.freemem(),
    ramTotal: os.totalmem(),
    cpuUso: cpu,
    cpuModelo: cpus[0]?.model?.trim() || 'Desconocido',
    cpuHilos: cpus.length,
    cpuMhz: cpus[0]?.speed || 0,
    disco: dsk,
    uptime: process.uptime(),
    node: process.version,
    procesoRss: process.memoryUsage().rss,
    ...cuentas
  }
}
