import { Box } from '@mui/material'
import type { FC } from 'react'

import { MobilePageTitle } from '@apps/pyconkr-2026/components/layout/MobilePageTitle'
import { CartStatus } from '@frontend/shop/components/features'
import { PageLayout } from '@frontend/site/components/page-layout'
import { useAppContext, usePageMeta } from '@frontend/site/contexts/app-context'

export const StoreCartPage: FC = () => {
  const { language } = useAppContext()
  const title = language === 'ko' ? '장바구니' : 'Cart'

  usePageMeta(title, { titleBanner: true, sponsorBanner: true })

  return (
    <PageLayout spacing={3}>
      <MobilePageTitle title={title} />
      <Box sx={{ width: '100%' }}>
        <CartStatus />
      </Box>
    </PageLayout>
  )
}
