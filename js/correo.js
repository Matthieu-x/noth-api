// Envío de correos por SendLib. Lo usan tanto la autenticación (verificar cuenta, resetear clave)
// como el panel de administración (avisar cuando se activa/quita un plan).

export async function enviarCorreo(para, asunto, html) {
  const r = await fetch(process.env.SENDLIB_URL || 'https://sendlib.samueltuoyo.com/api/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.SENDLIB_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.SENDLIB_FROM, to: para, subject: asunto, html }),
    signal: AbortSignal.timeout(15000)
  })
  if (!r.ok) throw new Error(`SendLib ${r.status}: ${(await r.text()).slice(0, 200)}`)
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export const plantilla = (titulo, texto, boton, url) => `<div style="font-family:'Courier New',monospace;max-width:420px;margin:0 auto;padding:24px;border:2px solid #000;border-radius:12px;color:#000;background:#fff">
<h2 style="margin:0 0 12px;text-transform:uppercase">${titulo}</h2>
<p style="font-size:14px;line-height:1.5">${texto}</p>
<p style="margin:24px 0"><a href="${url}" style="background:#000;color:#fff;padding:12px 20px;border-radius:4px;text-decoration:none;font-size:14px">${boton}</a></p>
<p style="font-size:11px;color:#777">Si el botón no funciona, copia este enlace en tu navegador:<br>${url}</p>
<p style="font-size:11px;color:#777">Si no fuiste tú, ignora este mensaje.</p>
</div>`

// URL pública del sitio, para armar enlaces dentro de los correos.
// En producción define BASE_URL en el .env (así nadie puede falsear el dominio).
export const base = (req) => (process.env.BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '')
