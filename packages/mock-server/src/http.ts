import type { DetailedErrorSchema, ErrorResponseSchema } from '@frontend/common/schemas/backendAPI'

import type { UserRow } from './db/types.ts'

export type Lang = 'ko' | 'en'

export type Context = {
  request: Request
  params: Record<string, string>
  query: URLSearchParams
  lang: Lang
  /** 세션 쿠키로 식별한 사용자. 로그인하지 않았으면 undefined */
  user: UserRow | undefined
  /** 응답에 넣을 절대 URL의 origin. 브라우저가 보고 있는 vite 개발 서버 주소다. */
  origin: string
}

export type Handler = (ctx: Context) => unknown

type Route = { method: string; segments: string[]; handler: Handler }

const toSegments = (pathname: string) => pathname.split('/').filter(Boolean)

const matchSegments = (segments: string[], actual: string[]): Record<string, string> | null => {
  if (segments.length !== actual.length) return null
  const params: Record<string, string> = {}
  for (const [index, segment] of segments.entries()) {
    if (segment.startsWith(':')) params[segment.slice(1)] = decodeURIComponent(actual[index])
    else if (segment !== actual[index]) return null
  }
  return params
}

/** 먼저 등록한 경로가 우선한다. 끝 슬래시는 무시한다. */
export class Router {
  private readonly routes: Route[] = []

  on(method: string, path: string, handler: Handler): void {
    this.routes.push({ method, segments: toSegments(path), handler })
  }

  match(method: string, pathname: string): { handler: Handler; params: Record<string, string> } | null {
    const actual = toSegments(pathname)
    for (const route of this.routes) {
      if (route.method !== method) continue
      const params = matchSegments(route.segments, actual)
      if (params) return { handler: route.handler, params }
    }
    return null
  }
}

/** 백엔드(drf-standardized-errors)와 같은 형식의 오류 응답 */
export class HttpError extends Error {
  readonly status: number
  readonly body: ErrorResponseSchema

  constructor(status: number, type: string, errors: DetailedErrorSchema[]) {
    super(errors[0]?.detail ?? type)
    this.status = status
    this.body = { type, errors }
  }
}

export const validationErrors = (errors: DetailedErrorSchema[]) => new HttpError(400, 'validation_error', errors)
export const invalid = (detail: string, attr: string | null = 'non_field_errors', code = 'invalid') => validationErrors([{ code, detail, attr }])
export const notFound = (detail = '찾을 수 없습니다.') => new HttpError(404, 'client_error', [{ code: 'not_found', detail, attr: null }])

export const requireUser = ({ user }: Context): UserRow => {
  if (user) return user
  throw new HttpError(403, 'client_error', [{ code: 'not_authenticated', detail: '자격 인증 데이터가 제공되지 않았습니다.', attr: null }])
}

export const requireAdmin = (ctx: Context): UserRow => {
  const user = requireUser(ctx)
  if (user.is_superuser) return user
  throw new HttpError(403, 'client_error', [{ code: 'permission_denied', detail: '이 작업을 수행할 권한(permission)이 없습니다.', attr: null }])
}

export const json = (body: unknown, status = 200, headers: HeadersInit = {}) => Response.json(body, { status, headers })
export const html = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } })

export const readJson = async <T>(ctx: Context): Promise<T> => {
  const text = await ctx.request.text()
  if (!text) return {} as T
  try {
    return JSON.parse(text) as T
  } catch {
    throw new HttpError(400, 'client_error', [{ code: 'parse_error', detail: 'JSON parse error', attr: null }])
  }
}

export const readForm = async ({ request }: Context): Promise<Record<string, string>> =>
  Object.fromEntries([...(await request.formData())].flatMap(([key, value]) => (typeof value === 'string' ? [[key, value]] : [])))

export const readFile = async (ctx: Context, field: string): Promise<File> => {
  const file = (await ctx.request.formData()).get(field)
  if (file instanceof File) return file
  throw invalid('This field is required.', field, 'required')
}

export const escapeHtml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
