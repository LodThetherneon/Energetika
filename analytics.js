(() => {
  const id = 'G-7ZFNBBCRRQ'
  const key = 'measurement'
  let loaded = false
  let choice = null
  let storageAvailable = true
  const banner = document.createElement('aside')
  banner.className = 'cookie-banner glass'
  banner.setAttribute('aria-label','Sütik')
  banner.innerHTML = `
    <div class="cookie-heading"><strong>Sütik</strong><button type="button" class="cookie-open">Beállítások</button></div>
    <p>Engedélyével a Google Analytics segítségével összesített látogatottsági adatokat gyűjtünk.</p>
    <div class="cookie-actions">
      <button type="button" value="yes">Elfogadom</button>
      <button type="button" value="no">Elutasítom</button>
    </div>`
  const settings = document.createElement('dialog')
  settings.id = 'cookie-settings'
  settings.setAttribute('aria-labelledby','settings-title')
  settings.innerHTML = `
    <div class="settings-body">
      <div class="cookie-heading">
        <h2 id="settings-title" tabindex="-1" autofocus>Sütibeállítások</h2>
        <button class="settings-close" aria-label="Bezárás"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19"/></svg></button>
      </div>
      <p>A megjelenést és a sütikkel kapcsolatos döntését a böngésző jegyzi meg.</p>
      <label class="measurement-switch">Látogatottságmérés<input type="checkbox" role="switch"></label>
      <p>A Google Analytics statisztikai sütikkel méri az oldalak látogatottságát. <a href="sutik.html">Sütitájékoztató</a></p>
      <button class="btn save-settings">Beállítások mentése</button>
      <button class="reset-settings">Alaphelyzet visszaállítása</button>
    </div>`
  const notice = document.createElement('div')
  notice.className = 'cookie-notice'
  notice.setAttribute('role','status')
  notice.hidden = true
  document.body.append(banner, settings, notice)
  const checkbox = settings.querySelector('input')
  const state = document.querySelector('#cookie-state')
  let noticeTimer

  function syncAnalytics() {
    const enabled = choice === 'yes'
    window['ga-disable-' + id] = !enabled
    if (!enabled) {
      if (location.protocol !== 'file:') {
        for (const name of ['_ga', '_ga_' + id.slice(2)]) {
          for (const domain of ['', '; Domain=' + location.hostname, '; Domain=energetikaitanusito1.hu']) {
            try { document.cookie = name + '=; Max-Age=0; Path=/' + domain } catch {}
          }
        }
      }
      return
    }
    if (loaded || location.protocol !== 'https:') return
    loaded = true
    window.dataLayer = window.dataLayer || []
    function gtag() { window.dataLayer.push(arguments) }
    gtag('js', new Date())
    gtag('config', id, {allow_google_signals:false, allow_ad_personalization_signals:false})
    const tag = document.createElement('script')
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
    tag.async = true
    document.head.append(tag)
  }
  function render() {
    checkbox.checked = choice === 'yes'
    banner.hidden = !!choice || settings.open
    if (state) state.textContent = choice === 'yes' ? 'A látogatottságmérés engedélyezve van.' :
      choice === 'no' ? 'A látogatottságmérés ki van kapcsolva.' : 'Még nem döntött a sütikről. A mérés jelenleg szünetel.'
    syncAnalytics()
  }
  function read() {
    let saved
    try { saved = localStorage.getItem(key) } catch { storageAvailable = false }
    choice = ['yes','no'].includes(saved) ? saved : null
    render()
  }
  function save(value) {
    choice = value
    try {
      if (value) localStorage.setItem(key, value)
      else localStorage.removeItem(key)
    } catch { storageAvailable = false }
    if (settings.open) settings.close()
    render()
    if (!storageAvailable) {
      notice.textContent = 'A böngésző nem engedi a mentést. A döntés csak ezen az oldalon érvényes.'
      notice.hidden = false
      clearTimeout(noticeTimer)
      noticeTimer = setTimeout(() => { notice.hidden = true }, 6000)
    }
  }
  for (const button of document.querySelectorAll('.cookie-open')) {
    button.setAttribute('aria-haspopup','dialog')
    button.setAttribute('aria-controls',settings.id)
    button.onclick = () => {
      checkbox.checked = choice === 'yes'
      settings.showModal()
      banner.hidden = true
    }
  }
  for (const button of banner.querySelectorAll('.cookie-actions button')) button.onclick = () => save(button.value)
  settings.querySelector('.settings-close').onclick = () => settings.close()
  settings.querySelector('.save-settings').onclick = () => save(checkbox.checked ? 'yes' : 'no')
  settings.querySelector('.reset-settings').onclick = () => save(null)
  settings.onclick = event => { if (event.target === settings) settings.close() }
  settings.onclose = () => { banner.hidden = !!choice }
  addEventListener('storage', event => { if (event.key === key || event.key === null) read() })
  addEventListener('pageshow', event => { if (event.persisted && storageAvailable) read() })
  read()
})()
