import type { MDXComponents } from 'mdx/types'
import { createRoot } from 'react-dom/client'

import {
  buildCommonContextOptions,
  captureSessionTokenFromURL,
  createQueryClient,
  initFaro,
  IS_DEBUG_ENV,
  registerChunkLoadErrorReloadHandler,
} from '@frontend/common/utils'
import { SiteApp, type SiteAppProps } from '@frontend/site/components/site-app'

type RenderSiteAppOptions = Omit<SiteAppProps, 'queryClient' | 'commonOptions'> & {
  mdxComponents: MDXComponents
  faroAppName: string
  faroTracing?: boolean
}

/** 연도별 행사 사이트의 진입점. Faro·세션 토큰 처리 후 #root에 렌더한다. */
export const renderSiteApp = ({ mdxComponents, faroAppName, faroTracing, ...props }: RenderSiteAppOptions) => {
  const queryClient = createQueryClient({ resetOnMutate: true })
  const commonOptions = buildCommonContextOptions({ appType: 'main', debug: IS_DEBUG_ENV, mdxComponents })

  initFaro({
    enabled: import.meta.env.PROD,
    tracing: faroTracing,
    url: import.meta.env.VITE_FARO_COLLECTOR_URL,
    app: {
      name: faroAppName,
      version: import.meta.env.VITE_APP_VERSION,
      environment: import.meta.env.MODE as 'development' | 'production',
    },
  })
  registerChunkLoadErrorReloadHandler()
  captureSessionTokenFromURL(import.meta.env.VITE_PYCONKR_BACKEND_SESSION_COOKIE_NAME)

  createRoot(document.getElementById('root')!).render(<SiteApp queryClient={queryClient} commonOptions={commonOptions} {...props} />)
}
