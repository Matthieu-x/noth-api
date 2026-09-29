// Panel de administración: solo lo puede usar la cuenta cuyo correo coincide con ADMIN_EMAIL (ver auth.js).
import express from 'express'
import { q } from './db.js'
import { usuarioActual, esAdmin, hoy, LIMITES } from './auth.js'
import { enviarCorreo, plantilla, esc, base } from './correo.js'

// Protege tanto la página /admin como las rutas /admin/* de abajo.
export async function soloAdmin(req, res, next) {
  try {
    const u = await usuarioActual(req)
    if (u && esAdmin(u.correo)) {
      req.usuarioAdmin = u
      return next()
    }
    if ((req.get('accept') || '').includes('text/html')) return res.redirect('/home')
    res.status(403).json({ creator: 'Noth', status: false, message: 'No tienes permiso para esto' })
  } catch (e) {
    console.error(e)
    res.status(500).json({ creator: 'Noth', status: false, message: 'Error del servidor' })
  }
}

export const adminRouter = express.Router()
adminRouter.use(express.json({ limit: '10kb' }))
adminRouter.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

adminRouter.get('/usuarios', async (req, res) => {
  try {
    const d = hoy()
    const { rows } = await q(
      `SELECT id, usuario, correo, verificado, plan, apikey,
              CASE WHEN dia_uso = ? THEN usos_hoy ELSE 0 END AS usos_hoy, creado
         FROM noth_usuarios ORDER BY creado DESC`,
      [d]
    )
    res.json({ creator: 'Noth', status: true, total: rows.length, data: rows })
  } catch (e) {
    console.error(e)
    res.status(500).json({ creator: 'Noth', status: false, message: 'No se pudo leer la lista de usuarios' })
  }
})

adminRouter.post('/usuarios/:id/plan', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const plan = req.body?.plan === 'vip' ? 'vip' : 'gratis'
    if (!Number.isInteger(id)) return res.status(400).json({ creator: 'Noth', status: false, message: 'Id inválido' })

    const { rows } = await q('UPDATE noth_usuarios SET plan = ? WHERE id = ? RETURNING usuario, correo, apikey', [plan, id])
    if (!rows[0]) return res.status(404).json({ creator: 'Noth', status: false, message: 'Usuario no encontrado' })

    const u = rows[0]
    const limite = plan === 'vip' ? LIMITES.vip : LIMITES.gratis
    enviarCorreo(
      u.correo,
      plan === 'vip' ? 'Tu plan VIP ya está activo en Noth' : 'Tu plan en Noth cambió',
      plantilla(
        plan === 'vip' ? '¡Bienvenido al plan VIP!' : 'Cambio de plan',
        `Hola <b>${esc(u.usuario)}</b>, tu plan en Noth ahora es <b>${plan === 'vip' ? 'VIP' : 'GRATIS'}</b>: hasta <b>${limite} solicitudes diarias</b> con tu API key <b>${esc(u.apikey)}</b>.`,
        'VER MI PERFIL',
        `${base(req)}/perfil`
      )
    ).catch((e) => console.error('[MAIL]', e.message))

    res.json({ creator: 'Noth', status: true, message: 'Plan actualizado', plan })
  } catch (e) {
    console.error(e)
    res.status(500).json({ creator: 'Noth', status: false, message: 'No se pudo actualizar el plan' })
  }
})

adminRouter.post('/usuarios/:id/eliminar', async (req, res) => {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id)) return res.status(400).json({ creator: 'Noth', status: false, message: 'Id inválido' })
    if (req.usuarioAdmin?.id === id) {
      return res.status(400).json({ creator: 'Noth', status: false, message: 'No puedes eliminar tu propia cuenta de administrador' })
    }
    const { rows } = await q('DELETE FROM noth_usuarios WHERE id = ? RETURNING id', [id])
    if (!rows[0]) return res.status(404).json({ creator: 'Noth', status: false, message: 'Usuario no encontrado' })
    res.json({ creator: 'Noth', status: true, message: 'Usuario eliminado' })
  } catch (e) {
    console.error(e)
    res.status(500).json({ creator: 'Noth', status: false, message: 'No se pudo eliminar el usuario' })
  }
})

adminRouter.use((req, res) => res.status(404).json({ creator: 'Noth', status: false, message: 'Ruta no encontrada' }))
