import { Box, Stack, Typography } from '@mui/material'
import type { FC } from 'react'

import { MobilePageTitle } from '@apps/pyconkr-2026/components/layout/MobilePageTitle'
import { useAppTranslation } from '@apps/pyconkr-2026/locales'
import { UserSignInAccount, UserSignInMethod } from '@frontend/shop/components/common'
import { OrderList } from '@frontend/shop/components/features'
import { PageLayout } from '@frontend/site/components/page-layout'
import { usePageMeta } from '@frontend/site/contexts/app-context'

export const StoreOrderHistoriesPage: FC = () => {
  const { t } = useAppTranslation()
  const title = t('store.orderHistories.title')

  usePageMeta(title, { titleBanner: true, sponsorBanner: true })

  return (
    <PageLayout spacing={3}>
      <MobilePageTitle title={title} />
      <Stack component="ul" sx={{ alignSelf: 'flex-start', pl: 3, m: 0, gap: 0.5 }}>
        <li>
          <Typography variant="body2">{t('store.orderHistories.notice')}</Typography>
        </li>
        <li>
          <Typography variant="body2" component="span">
            {t('store.orderHistories.signedInAs')}: <UserSignInMethod /> / <UserSignInAccount />
          </Typography>
        </li>
      </Stack>
      <Box sx={{ width: '100%' }}>
        <OrderList groupByYear />
      </Box>
    </PageLayout>
  )
}
