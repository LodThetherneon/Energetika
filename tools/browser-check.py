"""Run after node tools/build.mjs with Python Playwright. No live requests."""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
import json
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1] / 'dist'
base = 'https://example.test/'
widths = (320, 375, 390, 700, 701, 768, 930, 931, 991, 1024, 1190, 1191, 1280, 1440, 1920, 2560)

def check(engine):
    browser = engine.launch()
    page = browser.new_page(reduced_motion='reduce')
    page.set_default_timeout(4000)
    errors, tracking, submissions = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def intercept(route):
        url = urlparse(route.request.url)
        if url.hostname == 'www.googletagmanager.com':
            tracking.append(url.path)
            return route.fulfill(body="document.cookie='_ga=123; path=/'", content_type='application/javascript')
        if url.hostname != 'example.test':
            return route.abort()
        if url.path == '/api/turnstile':
            return route.fulfill(json={'enabled': False})
        if url.path == '/api/ajanlat':
            submissions.append(parse_qs(route.request.post_data))
            return route.fulfill(json={'message':'Ajánlatkérés elküldve'})
        f = root / (url.path.lstrip('/') or 'index.html')
        if f.is_file() and f.resolve().is_relative_to(root):
            return route.fulfill(path=f)
        route.abort()

    page.route('**/*', intercept)
    page.goto(base)
    assert page.locator('.cookie-actions button').all_inner_texts() == ['Elfogadom','Elutasítom']
    for width in (320, 480, 768, 1440):
        page.set_viewport_size(dict(width=width,height=840))
        box = page.locator('.cookie-banner').bounding_box()
        viewport = page.evaluate('document.documentElement.clientWidth')
        assert abs(viewport-box['x']-box['width']-(12 if viewport<=540 else 18)) < 1
    assert page.locator('#referenciak + #velemenyek a').get_attribute('href').endswith('263694768723265705')
    page.click('.cookie-actions button[value=no]')
    page.reload()
    assert not tracking and not page.is_visible('.cookie-banner')
    page.click('footer .cookie-open')
    page.wait_for_selector('#settings-title:focus')
    page.click('.reset-settings')
    page.click('.cookie-actions button[value=yes]')
    page.wait_for_function("document.cookie.includes('_ga=')")
    assert len(tracking) == 1
    page.click('footer .cookie-open')
    page.uncheck('.measurement-switch input')
    page.click('.save-settings')
    assert page.evaluate("window['ga-disable-G-7ZFNBBCRRQ'] && !document.cookie.includes('_ga=')")

    positions = {}
    canonical = set()
    for f in sorted(root.glob('*.html')):
        page.goto(base + f.name)
        assert page.locator('h1').count() == 1
        if f.stem != 'koszonjuk':
            canonical.add(page.get_attribute('link[rel=canonical]', 'href'))
        for data in page.locator('script[type="application/ld+json"]').all_text_contents():
            json.loads(data)
        for link in page.locator('a').evaluate_all("aa=>aa.map(a=>a.getAttribute('href'))"):
            u = urlparse(link)
            if u.scheme:
                continue
            target = root / u.path if u.path else f
            assert target.is_file() and (not u.fragment or ('id="'+u.fragment+'"') in target.read_text(encoding='utf-8-sig')), link
        for width in widths:
            page.set_viewport_size(dict(width=width, height=800))
            result = page.evaluate("""() => {
              const box = s => document.querySelector(s).getBoundingClientRect()
              const h = box('header')
              return {
                overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                header:['header','.brand','header nav','#theme','#toggle'].flatMap(s=>[box(s).x,box(s).width,box(s).height]),
                left:box('main h1').x, logo:box('.brand').x, indent:parseFloat(getComputedStyle(document.querySelector('.copy')||document.body).paddingLeft)||0,
                overlapped:box('header nav').width && (box('header nav').left < box('.brand').right || box('header nav').right > box('header .call').left + 1),
                right:box('#theme').right-h.right
              }
            }""")
            assert result['overflow']<=1 and not result['overlapped'] and result['right']<=1,(engine.name,f,width,result)
            expected = positions.setdefault(width,result['header'])
            assert max(abs(a-b) for a,b in zip(expected,result['header']))<1,(f,width,result)
            if f.stem in ('index','tanusitvany','palyazatiras'):
                assert abs(result['left']-result['indent']-result['logo'])<1,(f,width,result)
    assert canonical == {e.text for e in ET.parse(root/'sitemap.xml').findall('.//{*}loc')}
    page.goto(base)
    page.set_viewport_size(dict(width=390,height=844))
    page.click('#toggle')
    page.wait_for_selector('.drawer-panel:focus')
    assert page.evaluate("""() => {
        const mid = el => (el.getBoundingClientRect().left + el.getBoundingClientRect().right)/2
        const center = mid(document.querySelector('.copy'))
        const buttons = document.querySelectorAll('.copy .btn')
        return [...document.querySelectorAll('.copy .person,.copy p,.copy .grant-link')].every(el=>Math.abs(mid(el)-center)<1)
            && Math.abs((buttons[0].getBoundingClientRect().left+buttons[1].getBoundingClientRect().right)/2-center)<1
            && getComputedStyle(document.querySelector('.copy h1')).textAlign==='center'
    }""")
    page.click('#mobile-menu a[href="#referenciak"]')
    assert not page.is_visible('#mobile-menu')
    page.locator('.rail a').first.click()
    for _ in range(15):
        assert page.inner_text('.photo-title') == page.get_attribute('#gallery-dialog img','alt')
        page.keyboard.press('ArrowRight')
    page.keyboard.press('Escape')
    page.click('form .btn')
    page.wait_for_selector('form [aria-invalid=true]')
    assert not submissions and page.locator('[aria-invalid=true]').count() == 8
    for key,value in dict(name='Teszt Elek',email='test@example.org',phone='+36 20 123 4567',telepules='Győr',message='a'*2000,propertySize='80').items():
        page.fill('[name='+key+']',value)
    page.click('#property')
    page.click('#type1')
    assert '27 000' in page.inner_text('output')
    page.check('#privacy')
    page.click('form .btn')
    page.wait_for_url('**/koszonjuk.html')
    assert len(submissions)==1 and submissions[0]['propertySize']==['80']
    assert len(tracking)==1 and not errors,errors
    browser.close()
    print(engine.name, 'ok')

if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in (pw.chromium,pw.webkit,pw.firefox):
            check(engine)
