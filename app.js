// The white house stays underneath the hotel throughout the crossfade.
const hotel = document.querySelector('.villa .hotel')
hotel.decode().then(() => hotel.parentElement.classList.add('ready')).catch(() => {
  // Retain the house alone if the second photo cannot be decoded.
})

const form = document.querySelector('form')
function estimate() {
  const size = Number(form.elements.propertySize.value)
  const type = form.elements.propertyType.value
  const service = form.elements.service.value
  if (service !== 'certificate') {
    form.querySelector('output').value = service === 'both' ? 'A két szolgáltatásra közös ajánlatot adok' : 'A pályázatírás díját előre egyeztetjük'
    return
  }
  let price = ''
  if (type && Number.isInteger(size) && size >= 1 && size <= 1000) {
    if (type === 'Társasházi lakás' && size <= 140) price = size < 80 ? '25 000 Ft' : '27 000 Ft'
    if (type === 'Családi ház' && size < 150) price = '30 000 Ft'
    price = price ? 'Várható díj / ' + price : 'Egyedi ajánlatot adok'
  }
  form.querySelector('output').value = price
}
form.addEventListener('input', estimate)
addEventListener('pageshow', estimate)

const rail = document.querySelector('.rail')
const photos = [...rail.querySelectorAll('img')]
const dialog = document.querySelector('#gallery-dialog')
const large = dialog.querySelector('img')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let current = 0
function showPhoto(index) {
  current = (index + photos.length) % photos.length
  large.src = photos[current].src
  large.alt = photos[current].alt
  dialog.querySelector('.photo-title').textContent = large.alt
  dialog.querySelector('span').textContent = (current + 1) + ' / ' + photos.length
}
photos.forEach((photo, index) => {
  photo.parentElement.onclick = event => {
    if (!dialog.showModal) return
    event.preventDefault()
    showPhoto(index)
    dialog.showModal()
  }
})
dialog.querySelector('button').onclick = () => dialog.close()
dialog.onclick = event => { if (event.target === dialog) dialog.close() }
dialog.querySelectorAll('.controls button').forEach((button, index) => {
  button.onclick = () => showPhoto(current + (index ? 1 : -1))
})
dialog.onkeydown = event => {
  if (event.key === 'ArrowLeft') showPhoto(current - 1)
  if (event.key === 'ArrowRight') showPhoto(current + 1)
}

if (!motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.style.animation = 'arrive .65s var(--ease)'
      observer.unobserve(entry.target)
    }
  })
  document.querySelectorAll('.block').forEach(section => observer.observe(section))
}
if (!motion.matches && matchMedia('(hover:hover)').matches) {
  for (const pane of [document.querySelector('.stats')]) {
    pane.addEventListener('pointermove', event => {
      const rect = pane.getBoundingClientRect()
      pane.style.setProperty('--x', (event.clientX - rect.left) + 'px')
      pane.style.setProperty('--y', (event.clientY - rect.top) + 'px')
    })
  }
}
form.addEventListener('submit', async event => {
  event.preventDefault()
  const button = form.querySelector('.btn')
  const status = document.querySelector('#sendStatus')
  if (button.disabled) return
  expand(false)
  const errors = requestErrors(new FormData(form))
  if (form.elements.email.validity.typeMismatch) errors.email = 'Adjon meg érvényes email címet'
  if (showErrors(errors)) return
  if (location.protocol === 'file:') {
    status.textContent = 'A helyi előnézetben nincs levélküldés. Az ajánlatkérés a Netlify oldalon működik.'
    return
  }
  if (!verificationReady()) return
  button.disabled = true
  status.textContent = 'Küldés folyamatban…'
  try {
    const response = await fetch(form.action, {
      method:'POST', headers:{Accept:'application/json'}, body:new URLSearchParams(new FormData(form))
    })
    if (response.status === 429) {
      status.textContent = 'Túl sok kérés. Próbálja újra egy perc múlva.'
      return
    }
    const result = await response.json()
    if (response.ok && result.message === 'Ajánlatkérés elküldve') {
      form.reset()
      estimate()
      location.assign('/koszonjuk.html')
      return
    }
    if (response.status === 400 && result.errors) showErrors(result.errors)
    else if ([400,403,503].includes(response.status) && result.message) status.textContent = result.message
    else throw new Error()
  } catch {
    status.textContent = 'A küldést nem sikerült megerősíteni. Kérem, hívjon a +36 20 228 9575 számon vagy írjon az energetikaitanusito1@gmail.com címre.'
  } finally {
    button.disabled = false
    if (widgetId != null) window.turnstile.reset(widgetId)
  }
})
// A single animation loop owns the position during drift, swipes and arrow clicks.
const track = document.createElement('div')
track.className = 'track'
track.append(...rail.children)
rail.append(track)
let offset = 0, step = 0, previous = 0, frame = 0, visible = false
let manual = null, drag = null, swiped = false
function measure() {
  const width = track.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap)
  if (step) offset *= width / step
  step = width
  manual = null
  paint()
}
function paint() {
  if (!step) return
  while (offset >= step) {
    track.append(track.firstElementChild)
    offset -= step
  }
  while (offset < 0) {
    track.prepend(track.lastElementChild)
    offset += step
  }
  track.style.transform = 'translate3d(' + -offset + 'px,0,0)'
}
function start() {
  if (visible && !document.hidden && !dialog.open && !drag && !frame &&
      (manual || (!motion.matches && !rail.matches(':focus-within')))) {
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }
}
function tick(time) {
  frame = 0
  if (!visible || document.hidden || drag || dialog.open) return
  const dt = Math.min(50, Math.max(0, time - previous))
  if (manual) {
    const t = motion.matches ? 1 : Math.max(0, Math.min(1, (time - manual.start) / 440))
    const distance = manual.amount * (1 - Math.pow(1 - t, 3))
    offset += distance - manual.done
    manual.done = distance
    if (t === 1) manual = null
  } else if (!motion.matches && !rail.matches(':focus-within')) offset += dt * .044
  paint()
  start()
}
function advance(direction) {
  const remaining = manual ? manual.amount - manual.done : 0
  manual = {amount:direction * step + remaining, done:0, start:performance.now()}
  start()
}
measure()
new ResizeObserver(measure).observe(rail)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  start()
}).observe(rail)
document.addEventListener('visibilitychange', start)
motion.addEventListener('change', start)
dialog.addEventListener('close', () => {
  if (rail.contains(document.activeElement)) document.activeElement.blur()
  start()
})
rail.addEventListener('focusout', () => requestAnimationFrame(start))
rail.addEventListener('focusin', event => {
  if (drag) return
  const x = event.target.getBoundingClientRect().left - rail.getBoundingClientRect().left
  if (x < 0 || x + step - 18 > rail.clientWidth) {
    offset += x
    paint()
  }
})
document.querySelectorAll('.heading button').forEach((button, i) => {
  button.onclick = () => advance(i ? 1 : -1)
})
rail.ondragstart = () => false
rail.onpointerdown = event => {
  if (!event.isPrimary || event.button) return
  swiped = false
  manual = null
  drag = {x:event.clientX, id:event.pointerId}
}
rail.onpointermove = event => {
  if (drag?.id !== event.pointerId) return
  const delta = drag.x - event.clientX
  if (!swiped && Math.abs(delta) < 6) return
  swiped = true
  rail.setPointerCapture(event.pointerId)
  offset += delta
  drag.x = event.clientX
  paint()
}
function release(event) {
  if (event.pointerId !== drag?.id) return
  drag = null
  if (swiped && rail.contains(document.activeElement)) document.activeElement.blur()
  start()
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
rail.addEventListener('click', event => {
  if (swiped && event.detail) {
    event.preventDefault()
    event.stopPropagation()
  }
}, true)

const picker = form.querySelector('.picker')
const combo = document.querySelector('#property')
const list = document.querySelector('#choices')
const options = [...list.children]
const field = form.elements.propertyType
let active = 0
function highlight(i) {
  active = (i + options.length) % options.length
  options.forEach((option, n) => option.classList.toggle('active', n === active))
  combo.setAttribute('aria-activedescendant', options[active].id)
  const item = options[active]
  if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop
  else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
    list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight
}
function positionChoices() {
  if (list.hidden) return
  const rect = combo.getBoundingClientRect()
  const viewport = window.visualViewport
  const top = viewport?.offsetTop ?? 0
  const below = (viewport?.height ?? innerHeight) + top - rect.bottom - 12
  const above = rect.top - top - 92
  const upward = below < list.scrollHeight && above > below
  list.classList.toggle('upward', upward)
  list.style.maxHeight = Math.max(100, upward ? above : below) + 'px'
}
window.visualViewport?.addEventListener('resize', positionChoices)
window.addEventListener('resize', positionChoices)
window.addEventListener('scroll', positionChoices, {passive:true})
function expand(open) {
  list.hidden = !open
  if (open) positionChoices()
  combo.setAttribute('aria-expanded', String(open))
  if (open) highlight(Math.max(0,options.findIndex(o => o.textContent === field.value)))
  else combo.removeAttribute('aria-activedescendant')
}
function choose(value) {
  field.value = value
  if (value) clearIssue("propertyType")
  document.querySelector('#selectedType').textContent = value
  combo.classList.toggle('filled', !!value)
  options.forEach(o => o.setAttribute('aria-selected', String((o.dataset.value ?? o.textContent) === value)))
  expand(false)
  estimate()
}
combo.onclick = () => { combo.focus(); expand(list.hidden) }
options.forEach((o,i) => {
  o.onpointerenter = () => highlight(i)
  o.onclick = () => { choose(o.dataset.value ?? o.textContent); combo.focus() }
})
combo.onkeydown = event => {
  const k = event.key
  if (k === 'Escape' || k === 'Tab') return expand(false)
  if (['Enter',' '].includes(k) && !list.hidden) {
    event.preventDefault()
    return options[active].click()
  }
  if (!['ArrowDown','ArrowUp','Home','End'].includes(k)) return
  event.preventDefault()
  if (list.hidden) {
    expand(true)
    if (!field.value && k === "ArrowDown") return
  }
  highlight(k === 'Home' ? 0 : k === 'End' ? options.length - 1 : active + (k === 'ArrowDown' ? 1 : -1))
}
document.addEventListener('pointerdown', e => { if (!picker.contains(e.target)) expand(false) })
document.querySelectorAll('[data-type]').forEach(a => a.onclick = () => {
  form.elements.service.value = 'certificate'
  choose(a.dataset.type)
})
addEventListener('pageshow', () => choose(field.value))
form.addEventListener('reset', () => requestAnimationFrame(() => choose('')))

if (new URLSearchParams(location.search).get('szolgaltatas') === 'palyazatiras') {
  form.elements.service.value = 'grant'
  estimate()
}
const message = form.elements.message
const count = document.querySelector('#messageCount')
function updateMessageCount() {
  count.textContent = message.value.length + ' / ' + message.maxLength
  count.classList.toggle('limit', message.value.length === message.maxLength)
}
message.addEventListener('input', updateMessageCount)
form.addEventListener('reset', () => requestAnimationFrame(updateMessageCount))
addEventListener('pageshow', updateMessageCount)
updateMessageCount()
// Keep the visible errors linked to the controls, including the custom picker.
const issues = new Map()
const sendStatus = document.querySelector('#sendStatus')
for (const key of ['service','name','email','phone','telepules','propertyType','propertySize','message','privacy']) {
  const control = key === 'propertyType' ? combo : form.querySelector('[name="' + key + '"]')
  const container = control.closest('.services,.picker,.message-box,.approval') || control.parentElement
  const hint = document.createElement('em')
  hint.id = key + 'Error'
  hint.className = 'field-error'
  hint.hidden = true
  container.append(hint)
  control.setAttribute('aria-describedby', [control.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '))
  issues.set(key, {control,hint})
}
function clearIssue(key) {
  const issue = issues.get(key)
  if (!issue) return
  issue.control.removeAttribute('aria-invalid')
  issue.hint.hidden = true
  if (!form.querySelector('[aria-invalid=true]')) sendStatus.textContent = ''
}
function markIssue(key, description) {
  const {control,hint} = issues.get(key)
  control.setAttribute('aria-invalid', 'true')
  hint.textContent = description
  hint.hidden = false
}
function showErrors(errors) {
  let first
  for (const [key, {control}] of issues) {
    if (errors[key]) {
      markIssue(key, errors[key])
      first ??= control
    } else clearIssue(key)
  }
  if (!first) return false
  sendStatus.textContent = 'Kérem, javítsa a megjelölt mezőket'
  first.focus({preventScroll:true})
  first.scrollIntoView({block:'center',behavior:motion.matches ? 'instant' : 'smooth'})
  return true
}
form.addEventListener('input', event => {
  const key = event.target.name
  if (issues.get(key)?.hint.hidden === false && !requestErrors(new FormData(form))[key]) clearIssue(key)
})
form.addEventListener('reset', () => issues.forEach((_,key) => clearIssue(key)))

const area = form.elements.propertySize
let previousArea = ''
function allowedArea(value) {
  return !value || area.pattern && new RegExp('^(?:' + area.pattern + ')$').test(value)
}
function rejectArea() {
  markIssue('propertySize','Csak egész számot írjon be 1 és 1000 között')
}
area.addEventListener('beforeinput', event => {
  if (!event.cancelable || event.data == null || !event.inputType.startsWith('insert')) return
  const proposed = area.value.slice(0,area.selectionStart) + event.data + area.value.slice(area.selectionEnd)
  if (!allowedArea(proposed)) {
    event.preventDefault()
    rejectArea()
  }
})
area.addEventListener('input', () => {
  if (!allowedArea(area.value)) {
    area.value = previousArea
    rejectArea()
  } else previousArea = area.value
})
area.addEventListener('focus', () => { previousArea = area.value })
area.addEventListener('blur', () => {
  if (area.value && allowedArea(area.value)) clearIssue('propertySize')
})
form.noValidate = true

// Load the public configuration near the form, without exposing the secret key.
const panel = document.querySelector('#turnstile-panel')
const widget = document.querySelector('#turnstile-widget')
const info = document.querySelector('#turnstile-info')
const retry = document.querySelector('#turnstile-retry')
let state = 'idle'
let siteKey, widgetId, widgetSize
function showVerification(next, text = '') {
  state = next
  panel.hidden = next === 'off'
  info.textContent = text
  retry.hidden = next !== 'failed'
}
function verificationError() {
  showVerification('failed', 'A biztonsági ellenőrzés nem sikerült. Próbálja újra, vagy keressen telefonon.')
}
function renderWidget() {
  const size = widget.clientWidth < 300 ? 'compact' : 'flexible'
  if (widgetId != null) window.turnstile.remove(widgetId)
  widgetSize = size
  showVerification('pending')
  widgetId = window.turnstile.render(widget, {
    sitekey:siteKey, action:'ajanlat', size, language:'hu', theme:'auto',
    retry:'never',
    callback:() => showVerification('ready'),
    'expired-callback':() => showVerification('pending','Az ellenőrzés lejárt, frissítés folyamatban…'),
    'timeout-callback':verificationError,
    'error-callback':() => { verificationError(); return true }
  })
}
async function loadVerification() {
  if (state !== 'idle' && state !== 'failed') return
  if (location.protocol === 'file:') return showVerification('off')
  showVerification('loading','Biztonsági ellenőrzés betöltése…')
  try {
    const response = await fetch('/api/turnstile', {signal:AbortSignal.timeout(9000)})
    if (!response.ok) throw new Error()
    const config = await response.json()
    if (config.mailUnavailable) {
      document.querySelector('#mailNotice').hidden = false
      form.querySelector('.btn').disabled = true
    }
    if (config.enabled === false) return showVerification('off')
    if (!config.siteKey) throw new Error()
    siteKey = config.siteKey
    if (!window.turnstile) {
      await new Promise((resolve,reject) => {
        const script = document.createElement('script')
        const timer = setTimeout(() => { script.remove(); reject() },15000)
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async = true
        script.onload = () => { clearTimeout(timer); resolve() }
        script.onerror = () => { clearTimeout(timer); script.remove(); reject() }
        document.head.append(script)
      })
    }
    renderWidget()
  } catch { verificationError() }
}
function verificationReady() {
  if (state === 'off') return true
  if (widgetId != null && window.turnstile.getResponse(widgetId)) return true
  if (state === 'idle') loadVerification()
  if (state === 'pending') info.textContent = 'Kérem, fejezze be a biztonsági ellenőrzést.'
  panel.scrollIntoView({block:'center'})
  return false
}
retry.onclick = loadVerification
new ResizeObserver(() => {
  if (widgetId == null || !widget.clientWidth) return
  if ((widget.clientWidth < 300) !== (widgetSize === 'compact')) renderWidget()
}).observe(widget)
const nearForm = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return
  nearForm.disconnect()
  loadVerification()
}, {rootMargin:'500px'})
nearForm.observe(form)

