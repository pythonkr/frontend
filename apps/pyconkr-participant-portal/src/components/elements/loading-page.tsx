import { CircularProgress, Stack, Typography } from '@mui/material'
import type { FC } from 'react'

import { Page } from '@apps/pyconkr-participant-portal/components/page'
import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'

export const LoadingPage: FC = () => {
  const { t } = useAppTranslation()

  return (
    <Page>
      <Stack
        sx={{
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          flexGrow: 1,
        }}>
        <Typography variant="h4" component="h1" gutterBottom children={t('loadingPage.message')} />
        <CircularProgress />
      </Stack>
    </Page>
  )
}
