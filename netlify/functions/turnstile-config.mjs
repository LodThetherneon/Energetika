import { settings } from '../turnstile.mjs'

export const config = { path: '/api/turnstile' }

export default function handle(request) {
  const headers = { 'Cache-Control': 'no-store' }
  if (request.method !== 'GET') return new Response(null, {status: 405, headers})
  try {
    const config = settings(new URL(request.url).hostname)
    if (!process.env.RESEND_API_KEY?.trim()) config.mailUnavailable = true
    return Response.json(config, {headers})
  } catch {
    return Response.json({error:'configuration'}, {status:503, headers})
  }
}
