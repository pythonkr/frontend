import { CSRF_COOKIE, SESSION_COOKIE } from '#mock/config.ts'
import { now } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { UserRow } from '#mock/db/types.ts'
import { type Context, html, invalid, json, readForm, readJson, type Router } from '#mock/http.ts'
import type { SocialSignInProvider } from '@frontend/common/schemas/backendAPI'
import type { EmailSignInRequest, UserSignedInStatus } from '@frontend/shop/schemas'

const SESSION_PREFIX = 'mock-user-'
const COOKIE_ATTRIBUTES = 'Path=/; SameSite=Lax'

const parseCookies = (request: Request): Record<string, string> =>
  Object.fromEntries(
    (request.headers.get('Cookie') ?? '').split(/;\s*/).map((pair) => {
      const index = pair.indexOf('=')
      return [pair.slice(0, index), pair.slice(index + 1)]
    })
  )

/** 쿠키 값에 사용자 id를 담아, mock 서버를 다시 켜도 로그인이 유지되게 한다. */
export const userFromRequest = (request: Request): UserRow | undefined => {
  const session = parseCookies(request)[SESSION_COOKIE]
  const user = session?.startsWith(SESSION_PREFIX) ? db.users.get(session.slice(SESSION_PREFIX.length)) : undefined
  return user?.is_active ? user : undefined
}

export const hasCsrfCookie = (request: Request) => CSRF_COOKIE in parseCookies(request)
export const csrfCookie = () => `${CSRF_COOKIE}=mock-csrf-token; ${COOKIE_ATTRIBUTES}`
const signInCookie = (user: UserRow) => {
  user.last_login = now()
  return `${SESSION_COOKIE}=${SESSION_PREFIX}${user.id}; ${COOKIE_ATTRIBUTES}; Max-Age=1209600`
}
export const signOutCookie = () => `${SESSION_COOKIE}=; ${COOKIE_ATTRIBUTES}; Max-Age=0`

const accountOf = (userId: number) => db.socialAccounts.all().find(({ user }) => user === userId)

const signedIn = (user: UserRow): UserSignedInStatus => {
  const account = accountOf(user.id)
  return {
    status: 200,
    meta: { is_authenticated: true },
    data: {
      user: { id: user.id, display: user.nickname_ko ?? user.username, has_usable_password: true, email: user.email, username: user.username },
      methods: account
        ? [{ method: 'socialaccount', at: Math.floor(Date.now() / 1000), provider: account.provider as SocialSignInProvider, uid: account.uid }]
        : [],
    },
  }
}

const PROVIDERS: SocialSignInProvider[] = ['google', 'kakao', 'naver']
const notSignedIn = () =>
  json(
    {
      status: 401,
      data: { flows: [{ id: 'login' }, { id: 'provider_redirect', providers: PROVIDERS }, { id: 'provider_token', providers: PROVIDERS }] },
      meta: { is_authenticated: false },
    },
    401
  )

const accountsPage = ({ user }: Context) =>
  html(`<!doctype html><html lang="ko"><meta charset="utf-8"><title>PyCon KR mock 계정</title>
<body style="font-family:system-ui;max-width:560px;margin:48px auto;line-height:1.6">
<h1>mock 계정</h1>
<p>현재: <b>${user ? `${user.nickname_ko} (${user.email})` : '로그인하지 않음'}</b></p>
<p>바꾼 뒤에는 열려 있는 앱을 새로고침하세요.</p>
<form method="post" action="/__mock__/accounts" style="display:grid;gap:8px">
${db.socialAccounts
  .all()
  .filter(({ extra_data }) => extra_data.persona)
  .map(({ user: id, extra_data }) => `<button name="user" value="${id}">${db.users.get(id)?.nickname_ko} — ${String(extra_data.persona)}</button>`)
  .join('\n')}
<button name="user" value="">로그아웃</button>
</form>
<form method="post" action="/__mock__/reset"><p><button>데이터 초기화</button></p></form>
</body></html>`)

const redirect = (location: string, cookie?: string) =>
  new Response(null, { status: 302, headers: { Location: location, ...(cookie ? { 'Set-Cookie': cookie } : {}) } })

export const registerAuthRoutes = (router: Router, reset: () => void) => {
  router.on('GET', '/authn/social/browser/v1/auth/session', ({ user }) => (user ? signedIn(user) : notSignedIn()))
  router.on('DELETE', '/authn/social/browser/v1/auth/session', () => {
    const response = notSignedIn()
    response.headers.append('Set-Cookie', signOutCookie())
    return response
  })
  router.on('POST', '/authn/social/browser/v1/auth/login', async (ctx) => {
    const { email } = await readJson<EmailSignInRequest>(ctx)
    const user = db.users.all().find((row) => row.email === email && row.is_active)
    if (!user) throw invalid('mock 서버에 없는 이메일입니다.', 'email', 'email_password_mismatch')
    return json(signedIn(user), 200, { 'Set-Cookie': signInCookie(user) })
  })
  // 실제 SNS 인증 대신, 제공자마다 정해 둔 사용자로 바로 로그인시킨다.
  router.on('POST', '/authn/social/browser/v1/auth/provider/redirect', async (ctx) => {
    const { provider: requested, callback_url: callbackUrl } = await readForm(ctx)
    const account = db.socialAccounts.all().find(({ provider, extra_data }) => provider === requested && extra_data.persona)
    const user = db.users.get(account?.user)
    return user?.is_active ? redirect(callbackUrl, signInCookie(user)) : redirect(`${callbackUrl}?error=unknown&error_process=login`)
  })

  router.on('GET', '/', accountsPage)
  router.on('GET', '/__mock__/accounts', accountsPage)
  router.on('POST', '/__mock__/accounts', async (ctx) => {
    const user = db.users.get((await readForm(ctx)).user)
    return redirect('/', user ? signInCookie(user) : signOutCookie())
  })
  router.on('POST', '/__mock__/reset', () => {
    reset()
    return redirect('/')
  })
  // 로그인 화면의 "세션 쿠키 동기화" 버튼이 호출한다. mock은 쿠키를 localhost에서 공유하므로 할 일이 없다.
  router.on('POST', '/dev/set-cookie/', () => html('<p>mock 서버에서는 쿠키 동기화가 필요하지 않습니다. 이 탭을 닫아주세요.</p>'))
}
