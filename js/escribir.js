// Efecto de máquina de escribir para los títulos: escribir(elemento [, texto, milisegundosPorLetra])
// Si no le pasas texto, escribe el que ya tiene el elemento.
;(function () {
  const estilo = document.createElement('style')
  estilo.textContent = `
    .escribiendo::after {
      content: '';
      display: inline-block;
      width: 0.5em;
      height: 0.95em;
      margin-left: 3px;
      vertical-align: -0.1em;
      background: currentColor;
      animation: nothParpadeo 0.7s steps(1) infinite;
    }
    @keyframes nothParpadeo { 50% { opacity: 0; } }
    #header { min-height: 1.25em; }
  `
  document.head.appendChild(estilo)

  window.escribir = function (el, texto = el.textContent, ms = 60) {
    const id = (el._escritura = (el._escritura || 0) + 1) // si otra escritura empieza, esta se cancela sola
    el._destino = texto
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = texto
      el.classList.remove('escribiendo')
      return Promise.resolve()
    }
    const letras = [...texto]
    el.textContent = ''
    el.classList.add('escribiendo')
    return new Promise((resolver) => {
      let i = 0
      const t = setInterval(() => {
        if (el._escritura !== id) {
          clearInterval(t)
          return resolver()
        }
        el.textContent = letras.slice(0, ++i).join('')
        if (i >= letras.length) {
          clearInterval(t)
          el.classList.remove('escribiendo')
          resolver()
        }
      }, ms)
    })
  }
})()
