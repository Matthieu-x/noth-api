import express from 'express'
import path from 'path'
import fs from 'fs'
import { fileURLToPath, pathToFileURL } from 'url'
import { soloConSesion, cobrar } from '../js/auth.js'
import { claveDe, desdeCache, guardarCache, TTL_POR_DEFECTO } from '../js/cache.js'

const router = express.Router()

const API_DIR = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.join(API_DIR, '..')

const SAFE = /^[a-z0-9_-]+$/i               
const ENDPOINT_FILE = /^[a-z0-9_]+-[a-z0-9_-]+\.js$/i   

const listarEndpoints = () =>
  fs.readdirSync(API_DIR).filter((f) => ENDPOINT_FILE.test(f)).sort()

const leerMeta = (filePath) => {
  const code = fs.readFileSync(filePath, 'utf8')
  const prm = code.match(/export\s+const\s+prm\s*=\s*['"]([^'"]+)['"]/)?.[1] || 'query'
  const udf = code.match(/export\s+const\s+udf\s*=\s*['"]([^'"]+)['"]/)?.[1] || ''
  return { prm, udf }
}

const error404 = (res) => {
  res.status(404).json({ creator: 'Noth', status: false, message: 'Endpoint no encontrado' })
}

// Ordena SIEMPRE la respuesta igual: creator, status, message y total (si hay), lo demás y al final data.
// Así un endpoint nuevo no puede olvidar el creator ni desordenar las claves.
const ordenar = (r) => {
  if (r === null || typeof r !== 'object' || Array.isArray(r)) return { creator: 'Noth', status: true, data: r ?? null }
  const { creator, status, message, total, data, ...resto } = r
  return {
    creator: 'Noth',
    status: status !== false,
    ...(message !== undefined && { message }),
    ...(total !== undefined && { total }),
    ...resto,
    ...(data !== undefined && { data })
  }
}

router.get('/', soloConSesion, (req, res) => {
  const links = listarEndpoints().map((f) => `<a href="${f}">${f}</a>`).join('\n')
  res.type('html').send(`<!DOCTYPE html><html><body>\n${links}\n</body></html>`)
})

router.get('/:file([a-z0-9_-]+\\.js)', soloConSesion, (req, res) => {
  const file = req.params.file
  if (!ENDPOINT_FILE.test(file)) return error404(res)
  const filePath = path.join(API_DIR, file)
  if (!fs.existsSync(filePath)) return error404(res)
  const { prm, udf } = leerMeta(filePath)
  res.type('text').send(`export const prm = '${prm}';\nexport const udf = '${udf}';\n`)
})

router.get('/:categoria/:endpoint/ui', soloConSesion, (req, res) => {
  const rutaHtml = [path.join(API_DIR, 'ruta.html'), path.join(ROOT_DIR, 'ruta.html')]
    .find((p) => fs.existsSync(p))
  if (rutaHtml) return res.sendFile(rutaHtml)
  error404(res)
})

router.get('/:categoria/:endpoint', async (req, res) => {
  try {
    const { categoria, endpoint } = req.params
    if (!SAFE.test(categoria) || !SAFE.test(endpoint)) {
      return error404(res)
    }
    const filePath = path.join(API_DIR, `${categoria}-${endpoint}.js`)
    if (!fs.existsSync(filePath)) {
      return error404(res)
    }
    if (!(await cobrar(req, res))) return // API key obligatoria + límite diario (aplica a todos los endpoints)
    const modulo = await import(pathToFileURL(filePath).href + '?v=' + Date.now())

    // Caché compartida entre todos: mismos parámetros → misma respuesta, sin volver a golpear al proveedor.
    // Un endpoint puede desactivarla (resultados aleatorios) con `export const cache = false`,
    // o darle su propio tiempo de vida con `export const cacheTtl = segundos`.
    const cacheable = modulo.cache !== false
    const clave = cacheable ? claveDe(categoria, endpoint, req.query) : null
    if (cacheable) {
      const cacheado = await desdeCache(clave)
      if (cacheado) return res.set('X-Cache', 'HIT').json(cacheado)
    }

    const paramName = modulo.prm || 'query'
    const resultado = await modulo.default(req.query[paramName], req.query, req)
    const final = ordenar(resultado)
    if (cacheable && resultado?.status !== false) {
      await guardarCache(clave, final, typeof modulo.cacheTtl === 'number' ? modulo.cacheTtl : TTL_POR_DEFECTO)
    }
    res.set('X-Cache', cacheable ? 'MISS' : 'BYPASS').json(final)
  } catch (error) {
    console.error(error)
    res.status(500).json({ creator: 'Noth', status: false, message: 'Error en el servidor de la API' })
  }
})

router.get('/:categoria', soloConSesion, (req, res, next) => {
  if (req.params.categoria.includes('.')) return next()
  const endpointsHtml = path.join(ROOT_DIR, 'endpoints.html')
  if (fs.existsSync(endpointsHtml)) return res.sendFile(endpointsHtml)
  error404(res)
})

router.use((req, res) => {
  error404(res)
})

export default router