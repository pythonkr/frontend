import { CenteredPage, ErrorFallback } from "@frontend/common/components";
import type { FC } from "react";
import { useRouteError } from "react-router-dom";

import { IS_DEBUG_ENV } from "@apps/pyconkr-2026/consts";

// 없으면 React Router 기본 화면(스택 노출)이 뜬다. 쿼리 에러가 캐시에 남아 재시도는 새로고침.
export const RootErrorPage: FC = () => {
  const error = useRouteError();
  return (
    <CenteredPage>
      <ErrorFallback error={error instanceof Error ? error : new Error(String(error))} reset={() => window.location.reload()} debug={IS_DEBUG_ENV} />
    </CenteredPage>
  );
};
