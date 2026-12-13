import { CircularProgress, Stack, Typography } from '@mui/material'
import type { FC } from 'react'

import { Page } from '@apps/pyconkr-participant-portal/components/page'
import { useAppContext } from '@apps/pyconkr-participant-portal/contexts/app-context'

export const LoadingPage: FC = () => {
  const { language } = useAppContext()
  const loadingStr = language === 'ko' ? '페이지를 불러오는 중입니다...' : 'Loading...'

  return (
    <Page>
      <Stack
        sx={{
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          flexGrow: 1,
        }}>
        <Typography variant="h4" component="h1" gutterBottom children={loadingStr} />
        <CircularProgress />
      </Stack>
    </Page>
  )
}
