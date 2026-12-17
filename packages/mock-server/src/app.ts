import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'

import { MOCK_ORIGIN, MOCK_PORT } from './config.ts'
import { seedDb } from './db/seed/index.ts'
import { clearDb } from './db/store.ts'
import { type Context, HttpError, json, Router } from './http.ts'
import { registerDashboardRoutes } from './routes/admin-dashboard.ts'
import { registerTimetableRoutes } from './routes/admin-timetable.ts'
import { registerAdminRoutes } from './routes/admin.ts'
import { csrfCookie, hasCsrfCookie, registerAuthRoutes, userFromRequest } from './routes/auth.ts'
import { registerPortalRoutes } from './routes/portal.ts'
import { registerShopRoutes } from './routes/shop.ts'
import { registerSiteRoutes } from './routes/site.ts'

export const HEALTH_PATH = '/__mock__/health'

const resetDb = () => {
  clearDb()
  seedDb()
}

const createRouter = () => {
  const router = new Router()
  router.on('GET', HEALTH_PATH, () => ({ name: 'pyconkr-mock-server' }))
  router.on('GET', '/favicon.ico', () => undefined)
  registerAuthRoutes(router, resetDb)
  registerSiteRoutes(router)
  registerShopRoutes(router)
  registerPortalRoutes(router)
  registerTimetableRoutes(router)
  registerDashboardRoutes(router)
  registerAdminRoutes(router)
  return router
}

const originOf = (request: Request): string => {
  const referer = request.headers.get('Origin') ?? request.headers.get('Referer')
  return referer && URL.canParse(referer) ? new URL(referer).origin : MOCK_ORIGIN
}

const handle = async (router: Router, request: Request): Promise<Response> => {
  const url = new URL(request.url)
  const matched = router.match(request.method, url.pathname)
  if (!matched) {
    const detail = `mock 서버에 없는 API입니다: ${request.method} ${url.pathname}`
    console.warn(`[mock] ${detail}`)
    return json({ type: 'client_error', errors: [{ code: 'mock_not_implemented', detail, attr: null }] }, 501)
  }

  const ctx: Context = {
    request,
    params: matched.params,
    query: url.searchParams,
    lang: request.headers.get('Accept-Language')?.toLowerCase().startsWith('en') ? 'en' : 'ko',
    user: userFromRequest(request),
    origin: originOf(request),
  }
  try {
    const result = await matched.handler(ctx)
    if (result instanceof Response) return result
    return result === undefined ? new Response(null, { status: 204 }) : json(result)
  } catch (error) {
    if (error instanceof HttpError) return json(error.body, error.status)
    console.error(`[mock] ${request.method} ${url.pathname}`, error)
    const detail = error instanceof Error ? error.message : String(error)
    return json({ type: 'server_error', errors: [{ code: 'error', detail, attr: null }] }, 500)
  }
}

export const createMockHandler = () => {
  resetDb()
  const router = createRouter()
  return async (request: Request): Promise<Response> => {
    const response = await handle(router, request)
    if (!hasCsrfCookie(request)) response.headers.append('Set-Cookie', csrfCookie())
    return response
  }
}

const toRequest = (incoming: IncomingMessage): Request => {
  const headers = new Headers()
  for (const [name, value] of Object.entries(incoming.headers)) for (const item of [value ?? []].flat()) headers.append(name, item)
  const method = incoming.method ?? 'GET'
  const hasBody = method !== 'GET' && method !== 'HEAD'
  return new Request(`${MOCK_ORIGIN}${incoming.url ?? '/'}`, {
    method,
    headers,
    ...(hasBody ? { body: Readable.toWeb(incoming) as unknown as BodyInit, duplex: 'half' } : {}),
  })
}

const send = (response: Response, outgoing: ServerResponse) => {
  // Set-Cookie가 여러 개일 수 있어 하나로 합쳐지지 않게 따로 넣는다.
  const headers = Object.fromEntries([...response.headers].filter(([name]) => name !== 'set-cookie'))
  outgoing.writeHead(response.status, { ...headers, 'Set-Cookie': response.headers.getSetCookie() })
  if (response.body) Readable.fromWeb(response.body as unknown as NodeReadableStream).pipe(outgoing)
  else outgoing.end()
}

const isMockRunning = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${MOCK_ORIGIN}${HEALTH_PATH}`)
    return ((await response.json()) as { name?: string }).name === 'pyconkr-mock-server'
  } catch {
    return false
  }
}

/** mock 서버를 켠다. 같은 포트에 이미 켜져 있으면 그 서버를 함께 쓰고 null을 돌려준다. */
export const startMockServer = async (): Promise<Server | null> => {
  if (await isMockRunning()) return null
  const handler = createMockHandler()
  const server = createServer((incoming, outgoing) => {
    handler(toRequest(incoming))
      .then((response) => send(response, outgoing))
      .catch((error: unknown) => {
        console.error('[mock]', error)
        outgoing.writeHead(500).end()
      })
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(MOCK_PORT, 'localhost', () => resolve(server))
  })
}
