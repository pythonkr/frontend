export const MOCK_PORT = Number(process.env.MOCK_PORT ?? 8787)
export const MOCK_ORIGIN = `http://localhost:${MOCK_PORT}`

// 쿠키는 localhost의 모든 포트가 공유하므로, 로컬 백엔드의 로그인을 덮어쓰지 않도록 전용 이름을 쓴다.
export const SESSION_COOKIE = 'MOCK_PYCONKR_BACKEND_sessionid'
export const CSRF_COOKIE = 'MOCK_PYCONKR_BACKEND_csrftoken'

/** 앱을 mock 백엔드에 연결하는 환경변수. vite의 loadEnv는 dotenv 파일보다 실제 환경변수를 우선한다. */
export const MOCK_ENV = {
  VITE_PYCONKR_BACKEND_API_DOMAIN: MOCK_ORIGIN,
  VITE_PYCONKR_ACCOUNTS_DOMAIN: MOCK_ORIGIN,
  VITE_PYCONKR_BACKEND_SESSION_COOKIE_NAME: SESSION_COOKIE,
  VITE_PYCONKR_BACKEND_CSRF_COOKIE_NAME: CSRF_COOKIE,
}
