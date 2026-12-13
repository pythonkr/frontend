import { CircularProgress } from "@mui/material";
import { ErrorBoundary, Suspense } from "@suspensive/react";
import { matchQuery, MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { SnackbarProvider } from "notistack";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { CenteredPage, CommonContextProvider } from "@frontend/common/components";
import type { ContextOptions } from "@frontend/common/contexts";
import { initFaro, registerChunkLoadErrorReloadHandler } from "@frontend/common/utils";
import { ShopContextProvider } from "@frontend/shop/components/common";
import type { ContextOptions as ShopContextOptions } from "@frontend/shop/contexts";

import { Layout } from "./components/layouts/global";
import { LandingPage } from "./components/pages/home";
import { PyConKRMDXComponents } from "./consts/mdx_components";
import { AppContextProvider } from "./contexts/app_context_provider";
import { RegisteredRoutes, RouteDefinitions } from "./routes";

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
      queryClient.invalidateQueries({
        predicate: (query) => mutation.meta?.invalidates?.some((queryKey) => matchQuery({ queryKey }, query)) ?? true,
      });
      queryClient.resetQueries({
        predicate: (query) => mutation.meta?.invalidates?.some((queryKey) => matchQuery({ queryKey }, query)) ?? true,
      });
    },
  }),
});

// dev 서버에서는 vite proxy(/v1, /api)로 백엔드 호출 → relative URL 사용 (same-origin이라 CORS/쿠키 문제 회피)
const backendApiDomain = import.meta.env.DEV ? "" : import.meta.env.VITE_PYCONKR_BACKEND_API_DOMAIN;

const CommonOptions: ContextOptions = {
  appType: "admin",
  debug: true,
  language: "ko",
  baseUrl: ".",
  frontendDomain: import.meta.env.VITE_PYCONKR_FRONTEND_DOMAIN,
  backendApiDomain,
  backendApiAbsoluteDomain: import.meta.env.VITE_PYCONKR_BACKEND_API_DOMAIN,
  accountsDomain: import.meta.env.VITE_PYCONKR_ACCOUNTS_DOMAIN,
  backendApiTimeout: 10000,
  backendApiCSRFCookieName: import.meta.env.VITE_PYCONKR_BACKEND_CSRF_COOKIE_NAME,
  backendApiSessionCookieName: import.meta.env.VITE_PYCONKR_BACKEND_SESSION_COOKIE_NAME,
  mdxComponents: PyConKRMDXComponents,
};

const ShopOptions: ShopContextOptions = {
  language: "ko",
  shopImpAccountId: import.meta.env.VITE_PYCONKR_SHOP_IMP_ACCOUNT_ID,
};

initFaro({
  enabled: import.meta.env.PROD,
  url: import.meta.env.VITE_FARO_COLLECTOR_URL,
  app: {
    name: "pyconkr-admin",
    version: import.meta.env.VITE_APP_VERSION,
    environment: import.meta.env.MODE as "development" | "production",
  },
});
registerChunkLoadErrorReloadHandler();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary fallback={<CenteredPage>문제가 발생했습니다, 새로고침을 해주세요.</CenteredPage>}>
      <Suspense
        fallback={
          <CenteredPage>
            <CircularProgress />
          </CenteredPage>
        }
      >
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
);
