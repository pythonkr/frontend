import path from 'node:path'

import react from '@vitejs/plugin-react'
import { DateTime } from 'luxon'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'
import mkcert from 'vite-plugin-mkcert'
import svgr from 'vite-plugin-svgr'

const envDir = path.resolve(import.meta.dirname, 'dotenv')

// Faro 릴리스 식별: 빌드 시각(KST) + git short SHA. 예: 2026-06-17_14-30-12+abc1234
const buildVersion = () => `${DateTime.now().setZone('Asia/Seoul').toFormat('yyyy-MM-dd_HH-mm-ss')}+${process.env.GITHUB_SHA?.slice(0, 7) ?? 'local'}`

export const defineAppConfig = ({ frontendDomain }: { frontendDomain?: string } = {}) =>
  defineConfig(({ mode }) => {
    const env = loadEnv(mode, envDir, '')

    // 백엔드 응답 쿠키의 Domain 속성(예: pycon.kr) 제거 — localhost origin에서 브라우저가 저장 가능하도록.
    const proxyOptions: ProxyOptions = {
      target: env.VITE_PYCONKR_BACKEND_API_DOMAIN ?? '',
      changeOrigin: true,
      cookieDomainRewrite: '',
      headers: frontendDomain ? { 'X-Frontend-Domain': frontendDomain } : undefined,
    }

    return {
      envDir,
      define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(buildVersion()) },
      plugins: [react(), mkcert({ hosts: ['localhost'] }), svgr()],
      resolve: { tsconfigPaths: true },
      server: {
        host: 'localhost',
        proxy: { '/v1': proxyOptions, '/api': proxyOptions, '/authn': proxyOptions },
      },
    }
  })
