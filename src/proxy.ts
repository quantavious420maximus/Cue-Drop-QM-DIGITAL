import { NextResponse, type NextRequest } from 'next/server'
import { ROLE_COOKIE } from './domain/acces/token'
import { decideGate, GATE_COOKIE } from './lib/gate'
import { PATH_HEADER } from './lib/path-header'

const NO_INDEX = { 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }

/** The password gate for every page and every /api route. The decision itself is `decideGate`. */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const decision = await decideGate({ pathname, search, method: request.method, cookie: request.cookies.get(GATE_COOKIE)?.value, roleCookie: request.cookies.get(ROLE_COOKIE)?.value, env: process.env, now: new Date() })
  switch (decision.action) {
    case 'allow': {
      // the path travels with the request, for the layouts that frame a page without knowing which one (the event gate of the console)
      const forward = new Headers(request.headers)
      forward.set(PATH_HEADER, pathname)
      const response = NextResponse.next({ request: { headers: forward } })
      if (/^\/frontrow\/(?:96|400|960)\/[\w-]+\.webp$/.test(pathname)) {
        response.headers.set('Cache-Control', 'private, max-age=86400')
      }
      return response
    }
    case 'redirect':
      return NextResponse.redirect(new URL(decision.to, request.url), { headers: NO_INDEX })
    case 'forbidden':
      return new Response('Rolul tău nu are acces la această pagină.', { status: 403, headers: { ...NO_INDEX, 'Content-Type': 'text/plain; charset=utf-8' } })
    case 'unauthorized':
      return Response.json({ error: 'Neautorizat. Intră mai întâi cu parola.' }, { status: 401, headers: NO_INDEX })
    case 'unavailable':
      return new Response('Site-ul nu este configurat. Cere ajutor asistentului care l-a pus online.', { status: 503, headers: { ...NO_INDEX, 'Content-Type': 'text/plain; charset=utf-8' } })
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
