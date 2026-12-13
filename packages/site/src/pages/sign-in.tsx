import { Typography } from '@mui/material'
import type { FC } from 'react'

import { SocialSignInPanel } from '@frontend/common/components'
import { PageLayout } from '@frontend/site/components/page-layout'
import { useAppContext, usePageMeta } from '@frontend/site/contexts/app-context'

export const ShopSignInPage: FC = () => {
  const { language } = useAppContext()

  const signInTitleStr = language === 'ko' ? '로그인' : 'Sign In'

  usePageMeta(signInTitleStr, { titleBanner: true, sponsorBanner: false })

  return (
    <PageLayout spacing={6}>
      <Typography variant="h4" sx={{ textAlign: 'center', fontWeight: 'bolder' }} children={signInTitleStr} />
      <SocialSignInPanel dev={import.meta.env.DEV} />
    </PageLayout>
  )
}
