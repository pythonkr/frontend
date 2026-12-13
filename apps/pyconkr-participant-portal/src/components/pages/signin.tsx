import { Stack, Typography } from '@mui/material'
import type { FC } from 'react'
import { Trans } from 'react-i18next'

import { Page } from '@apps/pyconkr-participant-portal/components/page'
import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'
import { SocialSignInPanel } from '@frontend/common/components'
import { useEmail } from '@frontend/common/hooks/useEmail'

export const SignInPage: FC = () => {
  const { mailtoHref } = useEmail()
  const { t } = useAppTranslation()

  return (
    <Page>
      <Stack
        spacing={4}
        style={{ width: '100%', flexGrow: 1 }}
        sx={{
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Typography variant="h4" component="h1" gutterBottom children={t('signIn.title')} />
        <SocialSignInPanel dev={import.meta.env.DEV} maxWidth="480px" />
        <Typography
          variant="body2"
          color="textSecondary"
          style={{ marginTop: '1rem' }}
          children={<Trans t={t} i18nKey="signIn.contact" components={{ mail: <a href={mailtoHref}>{t('signIn.organizingCommittee')}</a> }} />}
        />
      </Stack>
    </Page>
  )
}
