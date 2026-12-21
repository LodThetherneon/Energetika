export function settings(hostname) {
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim()
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!siteKey && !secret && ['localhost','127.0.0.1'].includes(hostname)) return { enabled: false }
  if (!siteKey || !secret) throw new Error('Incomplete Turnstile configuration')
  return { enabled: true, siteKey }
}

export async function verifyTurnstile(token, hostname) {
  if (!settings(hostname).enabled) return true
  if (!token || token.length > 2048) return false
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    signal: AbortSignal.timeout(6000),
    body: new URLSearchParams({
      secret: process.env.TURNSTILE_SECRET_KEY.trim(),
      response: token
    })
  })
  if (!result.ok) throw new Error('Turnstile unavailable')
  const data = await result.json()
  return data.success === true && data.action === 'ajanlat' && data.hostname === hostname
}
