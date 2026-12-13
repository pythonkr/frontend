import { createTheme, CssBaseline, ThemeProvider } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { SnackbarProvider } from 'notistack'
import { type FC, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'

import { CenteredLoadingPage, CommonContextProvider } from '@frontend/common/components'
import {
  buildCommonContextOptions,
  createQueryClient,
  getStoredLanguage,
  initFaro,
  IS_DEBUG_ENV,
  registerChunkLoadErrorReloadHandler,
} from '@frontend/common/utils'

import { App } from './App.tsx'
import { ErrorPage } from './components/elements/error-page.tsx'
import { AppContext, type AppContextType } from './contexts/app-context.tsx'

const queryClient = createQueryClient()

const muiTheme = createTheme()

const CommonOptions = buildCommonContextOptions({ appType: 'participant_portal', debug: IS_DEBUG_ENV, mdxComponents: {} })

export const MainApp: FC = () => {
  const [appState, setAppContext] = useState<Omit<AppContextType, 'setAppContext'>>({
    language: getStoredLanguage(),
  })

  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ReactQueryDevtools initialIsOpen={false} />
        <SnackbarProvider>
          <BrowserRouter>
            <AppContext.Provider value={{ ...appState, setAppContext }}>
              <CommonContextProvider options={{ ...CommonOptions, language: appState.language }}>
                <ErrorBoundary fallback={ErrorPage}>
                  <Suspense fallback={<CenteredLoadingPage />}>
                    <ThemeProvider theme={muiTheme}>
                      <CssBaseline />
                      <App />
                    </ThemeProvider>
                  </Suspense>
                </ErrorBoundary>
              </CommonContextProvider>
            </AppContext.Provider>
          </BrowserRouter>
        </SnackbarProvider>
      </QueryClientProvider>
    </StrictMode>
  )
}

initFaro({
  enabled: import.meta.env.PROD,
  url: import.meta.env.VITE_FARO_COLLECTOR_URL,
  app: {
    name: 'pyconkr-participant-portal',
    version: import.meta.env.VITE_APP_VERSION,
    environment: import.meta.env.MODE as 'development' | 'production',
  },
})
registerChunkLoadErrorReloadHandler()

createRoot(document.getElementById('root')!).render(<MainApp />)
