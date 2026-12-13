import { CircularProgress, createTheme, CssBaseline, ThemeProvider } from "@mui/material";
import { ErrorBoundary, Suspense } from "@suspensive/react";
import { matchQuery, MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { SnackbarProvider } from "notistack";
import { type FC, StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { CenteredPage, CommonContextProvider } from "@frontend/common/components";
import type { ContextOptions } from "@frontend/common/contexts";
import { initFaro, registerChunkLoadErrorReloadHandler } from "@frontend/common/utils";

import { App } from "./App.tsx";
import { ErrorPage } from "./components/elements/error_page.tsx";
import { IS_DEBUG_ENV } from "./consts/index.ts";
import { LOCAL_STORAGE_LANGUAGE_KEY } from "./consts/local_stroage.ts";
import { AppContext, type AppContextType } from "./contexts/app_context.tsx";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
  mutationCache: new MutationCache({
    onSuccess: (_data, _variables, _context, mutation) => {
      queryClient.resetQueries({
        predicate: (query) => mutation.meta?.invalidates?.some((queryKey) => matchQuery({ queryKey }, query)) ?? true,
      });
    },
  }),
});

const muiTheme = createTheme();

// dev 서버에서는 vite proxy(/v1, /api)로 백엔드 호출 → relative URL 사용 (same-origin이라 CORS/쿠키 문제 회피)
const backendApiDomain = import.meta.env.DEV ? "" : import.meta.env.VITE_PYCONKR_BACKEND_API_DOMAIN;

const CommonOptions: ContextOptions = {
  appType: "participant_portal",
  language: "ko",
  debug: IS_DEBUG_ENV,
  baseUrl: ".",
  backendApiDomain,
  backendApiAbsoluteDomain: import.meta.env.VITE_PYCONKR_BACKEND_API_DOMAIN,
  accountsDomain: import.meta.env.VITE_PYCONKR_ACCOUNTS_DOMAIN,
  backendApiTimeout: 10000,
  backendApiCSRFCookieName: import.meta.env.VITE_PYCONKR_BACKEND_CSRF_COOKIE_NAME,
  backendApiSessionCookieName: import.meta.env.VITE_PYCONKR_BACKEND_SESSION_COOKIE_NAME,
  mdxComponents: {},
};

const SuspenseFallback = (
  <CenteredPage>
    <CircularProgress />
  </CenteredPage>
);

export const MainApp: FC = () => {
  const [appState, setAppContext] = useState<Omit<AppContextType, "setAppContext">>({
    language: (localStorage.getItem(LOCAL_STORAGE_LANGUAGE_KEY) as "ko" | "en" | null) ?? "ko",
  });

  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ReactQueryDevtools initialIsOpen={false} />
        <SnackbarProvider>
          <BrowserRouter>
            <AppContext.Provider value={{ ...appState, setAppContext }}>
              <CommonContextProvider options={{ ...CommonOptions, language: appState.language }}>
                <ErrorBoundary fallback={ErrorPage}>
                  <Suspense fallback={SuspenseFallback}>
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
  );
};

initFaro({
  enabled: import.meta.env.PROD,
  url: import.meta.env.VITE_FARO_COLLECTOR_URL,
  app: {
    name: "pyconkr-participant-portal",
    version: import.meta.env.VITE_APP_VERSION,
    environment: import.meta.env.MODE as "development" | "production",
  },
});
registerChunkLoadErrorReloadHandler();

createRoot(document.getElementById("root")!).render(<MainApp />);
