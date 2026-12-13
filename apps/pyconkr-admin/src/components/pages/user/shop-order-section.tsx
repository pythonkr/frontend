import { Alert, CircularProgress, Divider, Stack, Typography } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import type { FC } from 'react'

import { ErrorFallback } from '@apps/pyconkr-admin/components/elements/error-fallback'
import { OrderTable, type OrderTableRow } from '@apps/pyconkr-admin/components/pages/shop/_common/order-table'
import { useBackendAdminClient, useListPaginatedQuery } from '@frontend/common/hooks/useAdminAPI'

const InnerShopOrderSection: FC<{ userId: string }> = ErrorBoundary.with(
  { fallback: ErrorFallback },
  Suspense.with({ fallback: <CircularProgress /> }, ({ userId }) => {
    const client = useBackendAdminClient()
    const ordersQuery = useListPaginatedQuery<OrderTableRow>(client, 'shop', 'order', { user_id: userId })
    const orders = ordersQuery.data?.results ?? []

    return (
      <Stack spacing={2} sx={{ mt: 4 }}>
        <Divider />
        <Stack
          direction="row"
          sx={{
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
          <Typography variant="h6">스토어 주문 내역 ({orders.length})</Typography>
        </Stack>
        <Alert severity="info" variant="outlined">
          이 사용자의 모든 스토어 주문입니다. 환불·알림 등 액션은 주문 상세 페이지에서 수행할 수 있습니다.
        </Alert>
        <OrderTable orders={orders} emptyText="주문 내역이 없습니다." size="small" />
      </Stack>
    )
  })
)

export const ShopOrderSection: FC<{ userId: string }> = (props) => <InnerShopOrderSection {...props} />
