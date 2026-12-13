import { Stack, Typography } from '@mui/material'
import type { FC } from 'react'

import { Confetti, StyledFullWidthButton } from '@frontend/common/components/mdx-components'
import { useAppContext, usePageMeta } from '@frontend/site/contexts/app-context'

export const StoreThankYouPage: FC = () => {
  const { language } = useAppContext()
  const title = language === 'ko' ? '구매해주셔서 감사합니다!' : 'Thanks for your purchase!'
  const orderHistoryLabel = language === 'ko' ? '구매 내역 페이지로 가기' : 'Go to order history'
  const homeLabel = language === 'ko' ? '홈으로 가기' : 'Go to home'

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
            {orderHistoryLabel}
          </StyledFullWidthButton>
          <StyledFullWidthButton link="/" transparency={10}>
            {homeLabel}
          </StyledFullWidthButton>
        </Stack>
      </Stack>
    </Stack>
  )
}
