/// <reference types="vite-plugin-svgr/client" />

// 정의하지 않은 import.meta.env 키는 any 대신 타입 오류가 되도록 한다
interface ViteTypeOptions {
  strictImportMetaEnv: unknown
}

// dotenv/.env.* 값과 vite.shared.ts가 주입하는 VITE_APP_VERSION
interface ImportMetaEnv {
  readonly VITE_PYCONKR_FRONTEND_DOMAIN: string
  readonly VITE_PYCONKR_BACKEND_API_DOMAIN: string
  readonly VITE_PYCONKR_ACCOUNTS_DOMAIN: string
  readonly VITE_PYCONKR_BACKEND_CSRF_COOKIE_NAME: string
  readonly VITE_PYCONKR_BACKEND_SESSION_COOKIE_NAME: string
  readonly VITE_PYCONKR_SHOP_IMP_ACCOUNT_ID: string
  readonly VITE_FARO_COLLECTOR_URL: string
  readonly VITE_APP_VERSION: string
}
