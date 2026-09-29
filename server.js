import 'dotenv/config'
import express from 'express'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import apiRouter from './api/router.js'
import { authRouter, sesionValida, soloConSesion } from './js/auth.js'
import { iniciarDb } from './js/db.js'
import { obtenerEstado } from './js/estado.js'
import { redirigirEnlace } from './js/enlaces.js'
import { adminRouter, soloAdmin } from './js/admin.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const enVercel = Boolean(process.env.VERCEL)
const enRender = Boolean(process.env.RENDER)

const app = express()
app.disable('x-powered-by')
app.set('json spaces', 2) // JSON con sangría (más fácil de leer)
if (enVercel || enRender) app.set('trust proxy', 1) // para leer la IP real detrás del proxy

const pagina = (archivo) => (req, res) => {
  const ruta = path.join(__dirname, archivo)
  if (fs.existsSync(ruta)) return res.sendFile(ruta)
  res.status(404).send(`${archivo} no encontrado`)
}

// Públicas: login, registro, recuperar contraseña (si ya hay sesión, directo al home)
const soloInvitados = (archivo) => (req, res) =>
  sesionValida(req) ? res.redirect('/home') : pagina(archivo)(req, res)

app.get('/', (req, res) => res.redirect(sesionValida(req) ? '/home' : '/login'))
app.get(['/login', '/registro', '/recuperar'], soloInvitados('auth.html'))
app.get(['/vip', '/vip.html'], pagina('vip.html')) // tienda del plan VIP: pública, no necesita sesión
app.get('/reset', pagina('auth.html'))
app.get('/js/escribir.js', pagina('js/escribir.js')) // efecto de escritura de los títulos
app.get('/noth/:token', redirigirEnlace) // enlaces convertidos (video, avatar, música...) → archivo real
app.get('/health', (req, res) => res.json({ status: true, uptime: process.uptime() }))

app.use('/auth', authRouter)

// Privadas: sin cuenta verificada e iniciada no se pasa del login
app.get(['/home', '/home.html'], soloConSesion, pagina('home.html'))
app.get(['/status-api', '/status-api.html'], soloConSesion, pagina('status-api.html'))
app.get(['/perfil', '/perfil.html'], soloConSesion, pagina('perfil.html'))
app.get('/status-api/data', soloConSesion, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store').json(await obtenerEstado())
  } catch (e) {
    console.error(e)
    res.status(500).json({ status: false, message: 'No se pudo leer el estado' })
  }
})
app.get('/endpoints.html', soloConSesion, pagina('endpoints.html'))

// Panel de administración: solo entra la cuenta configurada en ADMIN_EMAIL (ver js/auth.js)
app.get(['/admin', '/admin.html'], soloConSesion, soloAdmin, pagina('admin.html'))
app.use('/admin', soloConSesion, soloAdmin, adminRouter)

app.use('/api', apiRouter)

app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ creator: 'Noth', status: false, message: 'Ruta no encontrada' })
  }
  res.status(404).send('Página no encontrada')
})

async function ipPublica() {
  try {
    const r = await fetch('https://api.ipify.org', { signal: AbortSignal.timeout(3000) })
    return (await r.text()).trim()
  } catch {
    return null
  }
}

if (!enVercel) {
  iniciarDb().catch((e) => console.error('[DB] No se pudo preparar la base de datos:', e.message))
  const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 24680)
  const HOST = process.env.HOST || '0.0.0.0'
  app.listen(PORT, HOST, async () => {
    if (!enRender) {
      const pub = await ipPublica()
      if (pub) console.log(`[INFO] Servidor encendido en: http://${pub}:${PORT}`)
    }
  })
}

export default app
