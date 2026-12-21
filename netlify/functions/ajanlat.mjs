import { verifyTurnstile } from '../turnstile.mjs'
import requestErrors from '../../validation.js'
import { renderMail } from '../mail-template.mjs'
import { createHash } from 'node:crypto'

export const config = {
  path: '/api/ajanlat',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] }
}

const limits = {name: 100, email: 254, phone: 40, telepules: 120, propertyType: 40, propertySize: 4, message: 2000}
const recipient = 'energetikaitanusito1@gmail.com'

export default async function handle(request) {
  const json = request.headers.get('accept')?.includes('application/json')
  function respond(status, message, errors) {
    const headers = {'Cache-Control':'no-store'}
    if (json) return Response.json({message, errors}, {status, headers})
    if (status === 200) return Response.redirect(new URL('/koszonjuk.html', request.url), 303)
    return new Response(message + ' / ' + recipient, {status, headers})
  }
  if (request.method !== 'POST') return respond(405, 'Csak POST kérés fogadható')
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) return respond(403, 'Érvénytelen forrás')
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded')
    return respond(415, 'Érvénytelen formátum')
  if (Number(request.headers.get('content-length')) > 65536) return respond(413, 'Túl hosszú üzenet')
  const body = await request.text()
  if (body.length > 65536) return respond(413, 'Túl hosszú üzenet')
  const fields = new URLSearchParams(body)
  if (fields.get('_honey')) return respond(400, 'Érvénytelen kérés')
  const errors = requestErrors(fields)
  if (Object.keys(errors).length) return respond(400, Object.values(errors)[0], errors)
  const service = fields.get('service')
  const services = new Map([
    ['certificate','Energetikai tanúsítvány'],
    ['grant','Pályázatírás'],
    ['both','Tanúsítvány és pályázatírás']
  ])

  const data = {service, serviceName:services.get(service)}
  for (const [key, limit] of Object.entries(limits)) {
    const raw = fields.get(key) || ''
    const value = (key === 'message' ? raw.replace(/\r\n/g, '\n') : raw).trim()
    if (value.length > limit || (key !== 'message' && /[\r\n\0]/.test(value)))
      return respond(400, 'Ellenőrizze a megadott adatok hosszát és formátumát')
    data[key] = value
  }
  const {name,email,phone,telepules,propertyType,propertySize,message} = data
  const failure = () => respond(503, 'A küldést nem sikerült megerősíteni. Kérem, keressen telefonon vagy emailben.')
  try {
    const verified = await verifyTurnstile(fields.get('cf-turnstile-response'), new URL(request.url).hostname)
    if (!verified) return respond(403, 'A biztonsági ellenőrzés lejárt vagy sikertelen. Kérem, próbálja újra.')
  } catch {
    return respond(503, 'A biztonsági ellenőrzés átmenetileg nem elérhető. Kérem, próbálja újra később.')
  }
  const secret = process.env.RESEND_API_KEY?.trim()
  if (!secret) return failure()
  const text = [
    'Szolgáltatás / ' + data.serviceName, 'Név / ' + name, 'Email / ' + email, phone && 'Telefon / ' + phone,
    telepules && 'Település / ' + telepules, propertyType && 'Ingatlan / ' + propertyType,
    propertySize && 'Alapterület / ' + propertySize + ' m²', message && '\nÜzenet\n' + message
  ].filter(Boolean).join('\n')
  const payload = JSON.stringify({
    from: 'Kiss Péter István <ajanlat@energetikaitanusito1.hu>',
    to: [recipient], reply_to: email,
    subject: 'Új ajánlatkérés / ' + data.serviceName, text, html:renderMail(data)
  })
  // Identical retries in a short time window must not generate extra mail.
  const key = createHash('sha256').update(payload + Math.floor(Date.now()/300000)).digest('hex')
  try {
    const result = await fetch('https://api.resend.com/emails', {
      method:'POST', body:payload, signal:AbortSignal.timeout(9000),
      headers:{'Authorization':'Bearer ' + secret, 'Content-Type':'application/json', 'Idempotency-Key':key}
    })
    if (!result.ok) {
      console.error('Resend HTTP', result.status)
      return failure()
    }
    if (!(await result.json()).id) return failure()
    return respond(200, 'Ajánlatkérés elküldve')
  } catch {
    return failure()
  }
}
