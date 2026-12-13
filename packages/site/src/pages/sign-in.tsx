import { Typography } from '@mui/material'
import type { FC } from 'react'

import { SocialSignInPanel } from '@frontend/common/components'
import { PageLayout } from '@frontend/site/components/page-layout'
import { usePageMeta } from '@frontend/site/contexts/app-context'
import { useSiteTranslation } from '@frontend/site/locales'

export const ShopSignInPage: FC = () => {
  const { t } = useSiteTranslation()

  const signInTitleStr = t('signIn.title')

  usePageMeta(signInTitleStr, { titleBanner: true, sponsorBanner: false })

  return (
    <PageLayout spacing={6}>
      <Typography variant="h4" sx={{ textAlign: 'center', fontWeight: 'bolder' }} children={signInTitleStr} />
      <SocialSignInPanel dev={import.meta.env.DEV} />
    </PageLayout>
  )
}
