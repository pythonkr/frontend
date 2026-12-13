import type { ContextOptions } from '@frontend/common/contexts'

export const IS_DEBUG_ENV = import.meta.env.MODE === 'development'

const LOCAL_STORAGE_LANGUAGE_KEY = 'language'

export const getStoredLanguage = (): 'ko' | 'en' => (localStorage.getItem(LOCAL_STORAGE_LANGUAGE_KEY) as 'ko' | 'en' | null) ?? 'ko'

export const storeLanguage = (language: 'ko' | 'en') => localStorage.setItem(LOCAL_STORAGE_LANGUAGE_KEY, language)

/** 환경변수에서 백엔드 연결 정보를 채운 CommonContext 옵션. */
export const buildCommonContextOptions = (
  options: Pick<ContextOptions, 'appType' | 'debug' | 'mdxComponents' | 'frontendDomain'>
): ContextOptions => ({
  language: 'ko',
  baseUrl: '.',
  // dev 서버에서는 vite proxy(/v1, /api)로 백엔드 호출 → relative URL 사용 (same-origin이라 CORS/쿠키 문제 회피)
  backendApiDomain: import.meta.env.DEV ? '' : import.meta.env.VITE_PYCONKR_BACKEND_API_DOMAIN,
  backendApiAbsoluteDomain: import.meta.env.VITE_PYCONKR_BACKEND_API_DOMAIN,
  accountsDomain: import.meta.env.VITE_PYCONKR_ACCOUNTS_DOMAIN,
  backendApiTimeout: 10000,
  backendApiCSRFCookieName: import.meta.env.VITE_PYCONKR_BACKEND_CSRF_COOKIE_NAME,
  backendApiSessionCookieName: import.meta.env.VITE_PYCONKR_BACKEND_SESSION_COOKIE_NAME,
  ...options,
})
