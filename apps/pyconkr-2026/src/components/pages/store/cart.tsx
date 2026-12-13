import { Box } from '@mui/material'
import type { FC } from 'react'

import { MobilePageTitle } from '@apps/pyconkr-2026/components/layout/MobilePageTitle'
import { useAppTranslation } from '@apps/pyconkr-2026/locales'
import { CartStatus } from '@frontend/shop/components/features'
import { PageLayout } from '@frontend/site/components/page-layout'
import { usePageMeta } from '@frontend/site/contexts/app-context'

export const StoreCartPage: FC = () => {
  const { t } = useAppTranslation()
  const title = t('store.cart.title')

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
