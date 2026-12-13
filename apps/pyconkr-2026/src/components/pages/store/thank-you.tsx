import { Stack, Typography } from '@mui/material'
import type { FC } from 'react'

import { useAppTranslation } from '@apps/pyconkr-2026/locales'
import { Confetti, StyledFullWidthButton } from '@frontend/common/components/mdx-components'
import { usePageMeta } from '@frontend/site/contexts/app-context'

export const StoreThankYouPage: FC = () => {
  const { t } = useAppTranslation()
  const title = t('store.thankYou.title')

  usePageMeta(title, { titleBanner: false, sponsorBanner: false })

  return (
    <Stack sx={{ minHeight: '70dvh', width: '100%', alignItems: 'center', justifyContent: 'center', py: 8, px: { xs: 2, sm: 4, lg: 16 } }}>
      <Confetti />
      <Stack spacing={4} sx={{ width: '100%', maxWidth: 600, alignItems: 'stretch' }}>
        <Typography variant="h4" sx={{ textAlign: 'center', fontWeight: 700 }}>
          {title}
        </Typography>
        <Stack spacing={2}>
          <StyledFullWidthButton link="/store/order-histories" transparency={10}>
            {t('store.thankYou.goToOrderHistory')}
          </StyledFullWidthButton>
          <StyledFullWidthButton link="/" transparency={10}>
            {t('store.thankYou.goToHome')}
          </StyledFullWidthButton>
        </Stack>
      </Stack>
    </Stack>
  )
}
