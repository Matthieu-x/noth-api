import express from 'express'
import crypto from 'crypto'
import { promisify } from 'util'
import { q } from './db.js'
import { enviarCorreo, plantilla, esc, base } from './correo.js'

const scrypt = promisify(crypto.scrypt)

export const LIMITES = { gratis: 150, vip: 1000 } // solicitudes diarias por plan

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'cololacalempira5@gmail.com').toLowerCase()
export const esAdmin = (correo) => typeof correo === 'string' && correo.toLowerCase() === ADMIN_EMAIL
const LONGITUD_KEY = 4 // letras que van después de "noth"
const COOKIE = 'noth_s'
const DIAS_SESION = 7
const TZ = process.env.TZ_LIMITE || 'America/Tegucigalpa' // el contador diario se reinicia a medianoche de esta zona

if (!process.env.SESSION_SECRET) console.warn('[AUTH] Falta SESSION_SECRET en el .env')
export const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('noth:' + process.env.TURSO_AUTH_TOKEN).digest('hex')

/* ---------- Firmas (cookie de sesión y enlaces de correo, sin tablas de tokens) ---------- */

const hmac = (txt) => crypto.createHmac('sha256', SECRET).update(txt).digest('base64url')

export function firmar(datos, minutosVida) {
  const cuerpo = Buffer.from(JSON.stringify({ ...datos, exp: Date.now() + minutosVida * 60000 })).toString('base64url')
  return `${cuerpo}.${hmac(cuerpo)}`
}

export function leerFirma(texto, proposito) {
  if (typeof texto !== 'string') return null
  const [cuerpo, firma] = texto.split('.')
  if (!cuerpo || !firma) return null
  const a = Buffer.from(firma)
  const b = Buffer.from(hmac(cuerpo))
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const datos = JSON.parse(Buffer.from(cuerpo, 'base64url').toString())
    return datos.p === proposito && datos.exp > Date.now() ? datos : null
  } catch {
    return null
  }
}

/* ---------- Contraseñas y API key ---------- */

export async function hashClave(clave) {
  const sal = crypto.randomBytes(16).toString('hex')
  return `${sal}:${(await scrypt(clave, sal, 64)).toString('hex')}`
}

export async function claveCorrecta(clave, guardada) {
  const [sal, h] = guardada.split(':')
  const calc = await scrypt(clave, sal, 64)
  const real = Buffer.from(h, 'hex')
  return calc.length === real.length && crypto.timingSafeEqual(calc, real)
}

// Cambia cuando cambia la contraseña: así los enlaces de reset se usan una sola vez y las sesiones viejas mueren.
const huella = (u) => crypto.createHash('sha256').update(u.clave).digest('hex').slice(0, 10)

const LETRAS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const nuevaKey = () => 'noth' + Array.from({ length: LONGITUD_KEY }, () => LETRAS[crypto.randomInt(LETRAS.length)]).join('')

export const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ }) // YYYY-MM-DD

/* ---------- Cookies ---------- */

function leerCookie(req, nombre) {
  for (const par of (req.headers.cookie || '').split(';')) {
    const i = par.indexOf('=')
    if (i > 0 && par.slice(0, i).trim() === nombre) return decodeURIComponent(par.slice(i + 1).trim())
  }
  return null
}

function ponerCookie(req, res, valor, segundos) {
  const seguro = req.secure || req.get('x-forwarded-proto') === 'https'
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(valor)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${segundos}${seguro ? '; Secure' : ''}`)
}

/* ---------- Sesión y protección de páginas ---------- */

export const sesionValida = (req) => Boolean(leerFirma(leerCookie(req, COOKIE), 'sesion'))

export async function usuarioActual(req) {
  const s = leerFirma(leerCookie(req, COOKIE), 'sesion')
  if (!s) return null
  const { rows } = await q('SELECT * FROM noth_usuarios WHERE id = ?', [s.uid])
  const u = rows[0]
  return u && u.verificado && huella(u) === s.f ? u : null
}

const esNavegacion = (req) => req.get('sec-fetch-dest') === 'document' || (req.get('accept') || '').includes('text/html')

// Páginas: mandan al login. fetch(): responden 401.
export function soloConSesion(req, res, next) {
  if (sesionValida(req)) return next()
  if (esNavegacion(req)) return res.redirect('/login')
  res.status(401).json({ creator: 'Noth', status: false, message: 'Inicia sesión' })
}

/* ---------- Límite diario (150 por usuario) ---------- */

// campo: solo valores internos, nunca datos del usuario. El límite depende del plan (gratis o vip).
async function consumir(campo, valor) {
  const d = hoy()
  const { rows } = await q(
    `UPDATE noth_usuarios
        SET usos_hoy = CASE WHEN dia_uso = ? THEN usos_hoy + 1 ELSE 1 END, dia_uso = ?
      WHERE ${campo} = ? AND verificado = 1
        AND (dia_uso != ? OR usos_hoy < CASE WHEN plan = 'vip' THEN ${LIMITES.vip} ELSE ${LIMITES.gratis} END)
      RETURNING usos_hoy, plan`,
    [d, d, valor, d]
  )
  if (!rows[0]) return null
  return { usadas: Number(rows[0].usos_hoy), limite: rows[0].plan === 'vip' ? LIMITES.vip : LIMITES.gratis }
}

// Se llama desde el router justo antes de ejecutar CUALQUIER endpoint de /api, así que los endpoints nuevos ya quedan protegidos.
// La API key es obligatoria (?apikey=nothXXXX o header x-api-key): tener la sesión iniciada no basta.
// Devuelve true si puede seguir; si no, ya respondió el error.
export async function cobrar(req, res) {
  try {
    const key = req.query.apikey || req.get('x-api-key')
    if (!key) {
      res.status(401).json({ creator: 'Noth', status: false, message: 'Falta tu API key. Agrégala así: ?apikey=nothXXXX' })
      return false
    }
    if (typeof key !== 'string' || !/^noth[A-Za-z]+$/.test(key)) {
      res.status(401).json({ creator: 'Noth', status: false, message: 'API key inválida' })
      return false
    }

    const consumo = await consumir('apikey', key)
    if (consumo === null) {
      const { rows } = await q('SELECT verificado, plan FROM noth_usuarios WHERE apikey = ?', [key])
      if (!rows[0]) res.status(401).json({ creator: 'Noth', status: false, message: 'API key inválida' })
      else if (!rows[0].verificado) res.status(403).json({ creator: 'Noth', status: false, message: 'Verifica tu correo para usar la API' })
      else {
        const limite = rows[0].plan === 'vip' ? LIMITES.vip : LIMITES.gratis
        res.status(429).json({ creator: 'Noth', status: false, message: `Límite diario alcanzado (${limite} solicitudes)` })
      }
      return false
    }

    res.set({ 'X-RateLimit-Limit': String(consumo.limite), 'X-RateLimit-Remaining': String(consumo.limite - consumo.usadas) })
    return true
  } catch (error) {
    console.error(error)
    res.status(500).json({ creator: 'Noth', status: false, message: 'Error en el servidor de la API' })
    return false
  }
}

/* ---------- hCaptcha y correo (SendLib) ---------- */

async function captchaOk(token, ip) {
  if (!token || typeof token !== 'string') return false
  try {
    const datos = new URLSearchParams({ secret: process.env.HCAPTCHA_SECRET, response: token, sitekey: process.env.HCAPTCHA_SITEKEY })
    if (ip) datos.set('remoteip', ip)
    const r = await fetch('https://api.hcaptcha.com/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: datos,
      signal: AbortSignal.timeout(8000)
    })
    return (await r.json()).success === true
  } catch {
    return false
  }
}

const enviarVerificacion = (req, u) =>
  enviarCorreo(
    u.correo,
    'Verifica tu cuenta en Noth',
    plantilla('Verifica tu cuenta', `Hola <b>${esc(u.usuario)}</b>, confirma tu correo para activar tu cuenta y recibir tu API key. El enlace vence en 24 horas.`, 'VERIFICAR CORREO', `${base(req)}/auth/verificar?t=${firmar({ p: 'verificar', uid: u.id }, 60 * 24)}`)
  )

const enviarReset = (req, u) =>
  enviarCorreo(
    u.correo,
    'Restablece tu contraseña en Noth',
    plantilla('Nueva contraseña', `Hola <b>${esc(u.usuario)}</b>, pediste restablecer tu contraseña. El enlace vence en 1 hora y solo funciona una vez.`, 'CAMBIAR CONTRASEÑA', `${base(req)}/reset?t=${firmar({ p: 'reset', uid: u.id, f: huella(u) }, 60)}`)
  )

/* ---------- Rutas /auth ---------- */

const RE_USUARIO = /^[a-zA-Z0-9_]{3,20}$/
const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const fallo = (res, codigo, message, extra = {}) => res.status(codigo).json({ status: false, message, ...extra })
const texto = (v) => (typeof v === 'string' ? v.trim() : '')
const errorClave = (c) => (typeof c !== 'string' || c.length < 8 || c.length > 100 ? 'La contraseña debe tener entre 8 y 100 caracteres' : null)

const ruta = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e)
    fallo(res, 500, 'Error del servidor, inténtalo más tarde')
  })

const intentos = new Map()
setInterval(() => {
  const ahora = Date.now()
  for (const [k, v] of intentos) if (v.hasta < ahora) intentos.delete(k)
}, 60000).unref()

const limitar = (max, ventanaMs) => (req, res, next) => {
  const k = `${req.ip}|${req.path}`
  const ahora = Date.now()
  const r = intentos.get(k)
  if (!r || r.hasta < ahora) intentos.set(k, { n: 1, hasta: ahora + ventanaMs })
  else if (++r.n > max) return fallo(res, 429, 'Demasiados intentos, espera unos minutos')
  next()
}

const buscarUsuario = async (dato) => (await q('SELECT * FROM noth_usuarios WHERE usuario = ? OR correo = ?', [dato, dato])).rows[0]

export const authRouter = express.Router()
authRouter.use(express.json({ limit: '10kb' }))
authRouter.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

authRouter.get('/config', (req, res) => res.json({ sitekey: process.env.HCAPTCHA_SITEKEY }))

authRouter.post('/registro', limitar(10, 10 * 60000), ruta(async (req, res) => {
  const usuario = texto(req.body?.usuario)
  const correo = texto(req.body?.correo).toLowerCase()
  const clave = req.body?.clave

  if (!RE_USUARIO.test(usuario)) return fallo(res, 400, 'Usuario: de 3 a 20 caracteres (letras, números o _)')
  if (correo.length > 120 || !RE_CORREO.test(correo)) return fallo(res, 400, 'Correo inválido')
  const errClave = errorClave(clave)
  if (errClave) return fallo(res, 400, errClave)
  if (!(await captchaOk(req.body?.captcha, req.ip))) return fallo(res, 400, 'Captcha inválido, inténtalo de nuevo')

  const hash = await hashClave(clave)
  for (let i = 0; i < 10; i++) {
    try {
      await q('INSERT INTO noth_usuarios (usuario, correo, clave, apikey) VALUES (?, ?, ?, ?)', [usuario, correo, hash, nuevaKey()])
      break
    } catch (e) {
      const m = String(e.message)
      if (m.includes('noth_usuarios.apikey') && i < 9) continue // la key salió repetida, se genera otra
      if (m.includes('noth_usuarios.usuario')) return fallo(res, 409, 'Ese usuario ya existe')
      if (m.includes('noth_usuarios.correo')) return fallo(res, 409, 'Ese correo ya está registrado')
      throw e
    }
  }

  const u = await buscarUsuario(usuario)
  try {
    await enviarVerificacion(req, u)
  } catch (e) {
    console.error('[MAIL]', e.message)
    return fallo(res, 502, 'Cuenta creada, pero no se pudo enviar el correo. Intenta ingresar y pulsa "Reenviar verificación".')
  }
  res.json({ status: true, message: 'Cuenta creada. Revisa tu correo y abre el enlace para verificarla.' })
}))

authRouter.get('/verificar', ruta(async (req, res) => {
  const s = leerFirma(req.query.t, 'verificar')
  if (!s) return res.redirect('/login?err=enlace')
  await q('UPDATE noth_usuarios SET verificado = 1 WHERE id = ?', [s.uid])
  res.redirect('/login?ok=verificado')
}))

authRouter.post('/reenviar', limitar(5, 10 * 60000), ruta(async (req, res) => {
  if (!(await captchaOk(req.body?.captcha, req.ip))) return fallo(res, 400, 'Captcha inválido, inténtalo de nuevo')
  const u = await buscarUsuario(texto(req.body?.usuario))
  if (u && !u.verificado) await enviarVerificacion(req, u).catch((e) => console.error('[MAIL]', e.message))
  res.json({ status: true, message: 'Si la cuenta existe y falta verificar, te enviamos un nuevo enlace.' })
}))

authRouter.post('/login', limitar(15, 10 * 60000), ruta(async (req, res) => {
  const dato = texto(req.body?.usuario)
  const clave = req.body?.clave
  if (!dato || typeof clave !== 'string' || clave.length > 100) return fallo(res, 400, 'Escribe tu usuario y contraseña')
  if (!(await captchaOk(req.body?.captcha, req.ip))) return fallo(res, 400, 'Captcha inválido, inténtalo de nuevo')

  const u = await buscarUsuario(dato)
  const correcta = u ? await claveCorrecta(clave, u.clave) : (await scrypt(clave, 'sin-usuario-0000', 64), false)
  if (!correcta) return fallo(res, 401, 'Usuario o contraseña incorrectos')
  if (!u.verificado) return fallo(res, 403, 'Primero verifica tu correo con el enlace que te enviamos.', { noVerificado: true })

  ponerCookie(req, res, firmar({ p: 'sesion', uid: u.id, f: huella(u) }, DIAS_SESION * 24 * 60), DIAS_SESION * 86400)
  res.json({ status: true, redirect: '/home' })
}))

authRouter.post('/logout', (req, res) => {
  ponerCookie(req, res, '', 0)
  res.json({ status: true })
})

authRouter.get('/yo', ruta(async (req, res) => {
  const u = await usuarioActual(req)
  if (!u) return fallo(res, 401, 'Inicia sesión')
  const limite = u.plan === 'vip' ? LIMITES.vip : LIMITES.gratis
  res.json({
    status: true,
    usuario: u.usuario,
    correo: u.correo,
    apikey: u.apikey,
    plan: u.plan,
    usos: u.dia_uso === hoy() ? Number(u.usos_hoy) : 0,
    limite,
    esAdmin: esAdmin(u.correo)
  })
}))

authRouter.post('/olvide', limitar(5, 10 * 60000), ruta(async (req, res) => {
  const correo = texto(req.body?.correo).toLowerCase()
  if (!RE_CORREO.test(correo)) return fallo(res, 400, 'Correo inválido')
  if (!(await captchaOk(req.body?.captcha, req.ip))) return fallo(res, 400, 'Captcha inválido, inténtalo de nuevo')
  const u = (await q('SELECT * FROM noth_usuarios WHERE correo = ?', [correo])).rows[0]
  if (u) await enviarReset(req, u).catch((e) => console.error('[MAIL]', e.message))
  res.json({ status: true, message: 'Si el correo está registrado, te enviamos un enlace para cambiar la contraseña.' })
}))

authRouter.post('/reset', limitar(10, 10 * 60000), ruta(async (req, res) => {
  const errClave = errorClave(req.body?.clave)
  if (errClave) return fallo(res, 400, errClave)
  const s = leerFirma(req.body?.t, 'reset')
  const u = s && (await q('SELECT * FROM noth_usuarios WHERE id = ?', [s.uid])).rows[0]
  if (!u || huella(u) !== s.f) return fallo(res, 400, 'El enlace no es válido, venció o ya fue usado')
  // Abrir el enlace desde su correo también prueba que el correo es suyo, por eso queda verificado.
  await q('UPDATE noth_usuarios SET clave = ?, verificado = 1 WHERE id = ?', [await hashClave(req.body.clave), u.id])
  res.json({ status: true, message: 'Contraseña actualizada. Ya puedes ingresar.' })
}))

authRouter.use((err, req, res, next) => fallo(res, 400, 'Solicitud inválida'))
