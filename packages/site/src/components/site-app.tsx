import { Global, type SerializedStyles } from '@emotion/react'
import { CssBaseline, type Theme, ThemeProvider } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { SnackbarProvider } from 'notistack'
import { type ComponentProps, type FC, StrictMode, useState } from 'react'
import { RouterProvider } from 'react-router/dom'

import { CenteredLoadingPage, CommonContextProvider, ErrorFallback } from '@frontend/common/components'
import type { ContextOptions } from '@frontend/common/contexts'
import { getStoredLanguage } from '@frontend/common/utils'
import { ShopContextProvider } from '@frontend/shop/components/common'
import type { ContextOptions as ShopContextOptions } from '@frontend/shop/contexts'
import { AppContext, type AppContextType } from '@frontend/site/contexts/app-context'

export type SiteAppProps = {
  queryClient: QueryClient
  commonOptions: ContextOptions
  title: string
  router: ComponentProps<typeof RouterProvider>['router']
  muiTheme: Theme
  globalStyles: SerializedStyles
}

const SHOP_OPTIONS: ShopContextOptions = {
  language: 'ko',
  shopImpAccountId: import.meta.env.VITE_PYCONKR_SHOP_IMP_ACCOUNT_ID,
}

export const SiteApp: FC<SiteAppProps> = ({ queryClient, commonOptions, title, router, muiTheme, globalStyles }) => {
  const [appState, setAppContext] = useState<Omit<AppContextType, 'setAppContext'>>({
    language: getStoredLanguage(),
    shouldShowTitleBanner: true,
    shouldShowSponsorBanner: false,

    currentSiteMapDepth: [],

    title,
  })

  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ReactQueryDevtools initialIsOpen={false} />
        <SnackbarProvider>
          <AppContext.Provider value={{ ...appState, setAppContext }}>
            <CommonContextProvider options={{ ...commonOptions, language: appState.language }}>
              <ShopContextProvider options={{ ...SHOP_OPTIONS, language: appState.language }}>
                <ErrorBoundary fallback={ErrorFallback}>
                  <Suspense fallback={<CenteredLoadingPage />}>
                    <ThemeProvider theme={muiTheme}>
                      <CssBaseline />
                      <Global styles={globalStyles} />
                      <RouterProvider router={router} />
                    </ThemeProvider>
                  </Suspense>
                </ErrorBoundary>
              </ShopContextProvider>
            </CommonContextProvider>
          </AppContext.Provider>
        </SnackbarProvider>
      </QueryClientProvider>
    </StrictMode>
  )
}
