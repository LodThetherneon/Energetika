function setDark(active) {
  document.documentElement.classList.toggle('dark', active)
  const theme = document.querySelector('#theme')
  if (theme) {
    theme.setAttribute('aria-pressed', String(active))
    const title = active ? 'Világos mód' : 'Sötét mód'
    if (theme.querySelector('svg')) {
      theme.title = title
      theme.setAttribute('aria-label', title)
    } else theme.textContent = title
  }
}
try { setDark(localStorage.getItem('dark') === 'true') } catch {}
document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('#theme')
  if (!button) return
  setDark(document.documentElement.classList.contains('dark'))
  button.onclick = () => {
    const active = !document.documentElement.classList.contains('dark')
    setDark(active)
    try { localStorage.setItem('dark', String(active)) } catch {}
  }
})
document.addEventListener('DOMContentLoaded', () => {
  if (!document.querySelector('#toggle')) return
  const header = document.querySelector('header')
  const toggle = document.querySelector('#toggle')
  const mobile = matchMedia('(max-width: 930px)')
  const drawer = document.createElement('dialog')
  drawer.id = 'mobile-menu'
  drawer.setAttribute('aria-label', 'Menü')
  drawer.innerHTML = `
    <div class="drawer-panel" tabindex="-1" autofocus>
      <button class="drawer-close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19"/></svg>Bezárás</button>
      <nav aria-label="Mobilmenü"></nav>
      <div class="drawer-foot">
        <a class="facebook" href="https://www.facebook.com/profile.php?id=100071476152463&amp;locale=hu_HU" target="_blank" rel="noopener" aria-label="Facebook-oldal"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.8-4.67 4.54-4.67 1.31 0 2.68.24 2.68.24v2.95h-1.51c-1.49 0-1.95.92-1.95 1.87V12h3.32l-.53 3.47h-2.79v8.38A12 12 0 0 0 24 12Z"/></svg></a>
        <a class="drawer-phone" href="tel:+36202289575">+36 20 228 9575</a>
      </div>
    </div>`
  document.body.append(drawer)
  toggle.setAttribute('aria-controls', drawer.id)
  toggle.setAttribute('aria-haspopup','dialog')
  const links = drawer.querySelector('nav')
  const home = document.querySelector('#kezdolap') ? '#kezdolap' : 'index.html#kezdolap'
  links.innerHTML = '<a href="' + home + '">Kezdőlap</a>'
  for (const link of header.querySelectorAll('nav a')) {
    links.append(link.cloneNode(true))
    if (link.getAttribute('href') === 'palyazatiras.html') {
      links.insertAdjacentHTML('beforeend','<a href="wekerle-plusz.html">Wekerle Plusz</a><a href="otthon-start.html">Otthon Start</a>')
    }
  }
  for (const [i,link] of [...links.children].entries()) link.style.setProperty('--order',i)
  let timer
  function finish() {
    clearTimeout(timer)
    drawer.close()
    drawer.classList.remove('closing')
    toggle.setAttribute('aria-expanded','false')
    document.documentElement.classList.remove('drawer-open')
  }
  function dismiss() {
    if (!drawer.open || drawer.classList.contains('closing')) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish()
    drawer.classList.add('closing')
    timer = setTimeout(finish,230)
  }
  toggle.onclick = () => {
    if (!mobile.matches || drawer.open) return
    document.documentElement.classList.add('drawer-open')
    toggle.setAttribute('aria-expanded','true')
    drawer.showModal()
    drawer.scrollTop = 0
  }
  drawer.oncancel = event => {
    event.preventDefault()
    dismiss()
  }
  drawer.onclick = event => {
    if (event.target.closest('a')) finish()
    else if (event.target === drawer || event.target.closest('button')) dismiss()
  }
  function updateHeader() {
    const compact = header.classList.contains('scrolled')
    const next = !mobile.matches && scrollY > (compact ? 4 : 16)
    if (next !== compact) header.classList.toggle('scrolled', next)
  }
  mobile.addEventListener('change', () => {
    if (drawer.open) finish()
    updateHeader()
  })
  addEventListener('pagehide', () => { if (drawer.open) finish() })
  addEventListener('pageshow', updateHeader)
  addEventListener('scroll', updateHeader, { passive:true })
  updateHeader()
})
// Ajánlatkérő nyíl: kattintáskor végigfut rajta a fényes csík, majd továbbvisz
document.addEventListener('click', event => {
  const cta = event.target.closest('.energy-cta')
  if (!cta || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  cta.classList.remove('fire')
  void cta.offsetWidth
  cta.classList.add('fire')
  if (!cta.href || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const samePage = cta.pathname === location.pathname && cta.search === location.search && cta.hash
  setTimeout(() => {
    const target = samePage && document.querySelector(cta.hash)
    if (!target) return location.assign(cta.href)
    history.pushState(null, '', cta.hash)
    target.scrollIntoView({behavior:'smooth'})
  }, 450)
})
document.addEventListener('animationend', event => {
  if (event.animationName === 'cta-shine') event.target.classList.remove('fire')
})
// Vissza az oldal tetejére: csak kellő görgetés után jelenik meg
document.addEventListener('DOMContentLoaded', () => {
  const up = document.createElement('button')
  up.type = 'button'
  up.className = 'to-top'
  up.title = 'Vissza az oldal tetejére'
  up.setAttribute('aria-label', up.title)
  up.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>'
  document.body.append(up)
  const update = () => up.classList.toggle('show', scrollY > Math.max(600, innerHeight * 1.1))
  addEventListener('scroll', update, {passive:true})
  addEventListener('resize', update)
  update()
  up.onclick = () => {
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollTo({top:0, behavior:instant ? 'auto' : 'smooth'})
    document.querySelector('header .brand')?.focus({preventScroll:true})
  }
})