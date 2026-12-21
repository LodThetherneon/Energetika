import test from 'node:test'
import assert from 'node:assert/strict'
import handle from '../netlify/functions/ajanlat.mjs'

test('Resend ajánlatküldés külső hálózat nélkül', async t => {
  delete process.env.TURNSTILE_SITE_KEY
  delete process.env.TURNSTILE_SECRET_KEY
  const calls = []
  const send = (values = {}, origin = 'https://localhost', accept = 'application/json') =>
    handle(new Request('https://localhost/api/ajanlat',{
      method:'POST', headers:{origin,accept},
      body:new URLSearchParams({name:'Teszt Elek', email:'test@example.org', telepules:'Győr', phone:'+36 20 123 4567', service:'certificate', propertyType:'Egyéb', propertySize:'1', message:'1234567890', privacy:'accepted', ...values})
    }))
  t.mock.method(globalThis,'fetch',async (url, options) => {
    calls.push({url,options})
    return Response.json({id:'simulated'})
  })
  delete process.env.RESEND_API_KEY
  assert.equal((await send()).status,503)
  process.env.RESEND_API_KEY = 'test'
  for (const bad of [{name:' '},{email:'x'},{email:'x@y.hu,z@y.hu'},{_honey:'filled'},{propertySize:'-1'},{message:'x'.repeat(2001)},{service:'invalid'}])
    assert.equal((await send(bad)).status,400)
  for (const key of ['name','email','telepules','phone','propertySize','propertyType','message','service','privacy']) {
    const response = await send({[key]:''})
    assert.equal(response.status,400)
    assert.ok((await response.json()).errors[key])
  }
  for (const propertySize of ['0','00','001','1.2','1e2','1001','-2','+5','1 2'])
    assert.equal((await send({propertySize})).status,400)
  for (const bad of [{message:'123456789 '},{privacy:'no'},{phone:'abc'},{telepules:'  '},{propertyType:'Más'}])
    assert.equal((await send(bad)).status,400)
  assert.equal((await send({},'https://elsewhere.org')).status,403)
  assert.equal(calls.length,0)
  assert.equal((await send({to:'evil@example.org'})).status,200)
  assert.equal((await send({},undefined,'text/html')).status,303)
  const {options,url} = calls[0]
  assert.equal(url,'https://api.resend.com/emails')
  assert.equal(options.headers.Authorization,'Bearer test')
  assert.equal(options.headers['Idempotency-Key'],calls[1].options.headers['Idempotency-Key'])
  const payload = JSON.parse(options.body)
  assert.deepEqual(payload.to,['energetikaitanusito1@gmail.com'])
  assert.equal(payload.reply_to,'test@example.org')
  assert.match(payload.text,/Győr/)
  for (const service of ['grant','both']) {
    assert.equal((await send({service,propertyType:'Családi ház',propertySize:'90',message:'a\r\n'.repeat(1000)})).status,200)
    const mail = JSON.parse(calls.at(-1).options.body)
    assert.match(mail.subject,/pályázatírás/i)
    assert.match(mail.html,/Egyeztetés alapján/)
    assert.doesNotMatch(mail.html,/30 000 Ft/)
  }
  assert.equal((await send({propertySize:'1000',message:'á'.repeat(2000)})).status,200)
  fetch.mock.mockImplementation(async()=>Response.json({error:'no id'}))
  assert.equal((await send()).status,503)
  fetch.mock.mockImplementation(async()=>{ throw Error('offline') })
  assert.equal((await send()).status,503)
})
import {renderMail} from '../netlify/mail-template.mjs'
test('HTML levél / biztonságos szöveg és ár', () => {
  const html = renderMail({name:'<b>név</b>', email:'test@example.org', message:'<img src=x>\nMásodik sor',propertyType:'Társasházi lakás',propertySize:'80'})
  assert.doesNotMatch(html,/<img|<b>/)
  assert.match(html,/27 000 Ft/)
  assert.match(html,/mailto:test@example.org/)
  assert.match(html,/<br>Második sor/)
})
