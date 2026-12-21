import { settings } from '../turnstile.mjs'

export const config = { path: '/api/turnstile' }

export default function handle(request) {
  const headers = { 'Cache-Control': 'no-store' }
  if (request.method !== 'GET') return new Response(null, {status: 405, headers})
  try {
    return Response.json(settings(new URL(request.url).hostname), {headers})
  } catch {
    return Response.json({error:'configuration'}, {status:503, headers})
  }
}
