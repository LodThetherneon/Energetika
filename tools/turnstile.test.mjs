import test from 'node:test'
import assert from 'node:assert/strict'
import config from '../netlify/functions/turnstile-config.mjs'
import submit from '../netlify/functions/ajanlat.mjs'

test('Turnstile configuration, Siteverify checks and mail gate', async t => {
  const origin = 'https://localhost'
  const read = () => config(new Request(origin+'/api/turnstile'))
  const send = (token = '') => submit(new Request(origin+'/api/ajanlat', {
    method:'POST', headers:{origin,accept:'application/json'},
    body:new URLSearchParams({name:'Teszt Elek', email:'test@example.org', telepules:'Győr',
      phone:'+36 20 123 4567', service:'grant', propertyType:'Egyéb', propertySize:'85',
      message:'Kérek ajánlatot', privacy:'accepted','cf-turnstile-response':token})
  }))
  delete process.env.TURNSTILE_SITE_KEY
  delete process.env.TURNSTILE_SECRET_KEY
  process.env.RESEND_API_KEY='mock'
  let emails = 0, checks = 0
  let response
  t.mock.method(globalThis,'fetch',async (url, opts) => {
    if (url === 'https://api.resend.com/emails') {
      emails++
      assert.ok(!opts.body.includes('mock-token'))
      return Response.json({id:'simulated'})
    }
    assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.deepEqual(Object.fromEntries(opts.body),{secret:'mock-secret',response:'mock-token'})
    checks++
    if (response === null) throw new Error('offline')
    return Response.json(response)
  })
  assert.deepEqual(await read().json(),{enabled:false})
  assert.equal(config(new Request('https://energetikaitanusito1.hu/api/turnstile')).status,503)
  process.env.TURNSTILE_SITE_KEY='public'
  assert.equal(read().status,503)
  assert.equal((await send()).status,503)
  process.env.TURNSTILE_SECRET_KEY='mock-secret'
  assert.deepEqual(await read().json(),{enabled:true,siteKey:'public'})
  delete process.env.RESEND_API_KEY
  assert.equal((await read().json()).mailUnavailable,true)
  assert.equal((await send()).status,403)
  process.env.RESEND_API_KEY='mock'
  for (const token of ['', 'a'.repeat(2049)]) assert.equal((await send(token)).status,403)
  assert.equal(checks,0)
  const valid={success:true,action:'ajanlat',hostname:'localhost'}
  for (response of [{...valid,success:false},{...valid,action:'other'},{...valid,hostname:'other.example'}]) {
    assert.equal((await send('mock-token')).status,403)
  }
  response=null
  assert.equal((await send('mock-token')).status,503)
  assert.equal(emails,0)
  response=valid
  assert.equal((await send('mock-token')).status,200)
  assert.equal(emails,1)
  delete process.env.TURNSTILE_SITE_KEY
  assert.equal((await send('mock-token')).status,503)
})
