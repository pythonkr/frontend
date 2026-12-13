import { ErrorBoundary, Suspense } from '@suspensive/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { SnackbarProvider } from 'notistack'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'

import { CenteredLoadingPage, CenteredPage, CommonContextProvider } from '@frontend/common/components'
import { buildCommonContextOptions, createQueryClient, initFaro, registerChunkLoadErrorReloadHandler } from '@frontend/common/utils'
import { ShopContextProvider } from '@frontend/shop/components/common'
import type { ContextOptions as ShopContextOptions } from '@frontend/shop/contexts'

import { Layout } from './components/layouts/global'
import { LandingPage } from './components/pages/home'
import { PyConKRMDXComponents } from './consts/mdx-components'
import { AppContextProvider } from './contexts/app-context-provider'
import { RegisteredRoutes, RouteDefinitions } from './routes'

const queryClient = createQueryClient({ invalidateOnSuccess: true })

const CommonOptions = buildCommonContextOptions({
  appType: 'admin',
  debug: true,
  frontendDomain: import.meta.env.VITE_PYCONKR_FRONTEND_DOMAIN,
  mdxComponents: PyConKRMDXComponents,
})

const ShopOptions: ShopContextOptions = {
  language: 'ko',
  shopImpAccountId: import.meta.env.VITE_PYCONKR_SHOP_IMP_ACCOUNT_ID,
}

initFaro({
  enabled: import.meta.env.PROD,
  url: import.meta.env.VITE_FARO_COLLECTOR_URL,
  app: {
    name: 'pyconkr-admin',
    version: import.meta.env.VITE_APP_VERSION,
    environment: import.meta.env.MODE as 'development' | 'production',
  },
})
registerChunkLoadErrorReloadHandler()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallback={<CenteredPage>문제가 발생했습니다, 새로고침을 해주세요.</CenteredPage>}>
      <Suspense fallback={<CenteredLoadingPage />}>
        <QueryClientProvider client={queryClient}>
          <ReactQueryDevtools buttonPosition="bottom-right" position="right" />
          <CommonContextProvider options={CommonOptions}>
            <ShopContextProvider options={ShopOptions}>
              <SnackbarProvider>
                <AppContextProvider>
                  <BrowserRouter>
                    <Routes>
                      <Route element={<Layout routes={RouteDefinitions} />}>
                        <Route path="/" element={<LandingPage />} />
                        {Object.entries(RegisteredRoutes).map(([path, element]) => (
                          <Route key={path} path={path} element={element} />
                        ))}
                        <Route path="*" element={<Navigate to="/" />} />
                      </Route>
                    </Routes>
                  </BrowserRouter>
                </AppContextProvider>
              </SnackbarProvider>
            </ShopContextProvider>
          </CommonContextProvider>
        </QueryClientProvider>
      </Suspense>
    </ErrorBoundary>
  </StrictMode>
)
