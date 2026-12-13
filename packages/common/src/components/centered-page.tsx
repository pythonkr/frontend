import { CircularProgress, Stack } from '@mui/material'
import type { FC, PropsWithChildren } from 'react'
export const CenteredPage: FC<PropsWithChildren> = ({ children }) => (
  <Stack
    sx={{
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '80vh',
      maxHeight: '100%',
    }}>
    {children}
  </Stack>
)

export const CenteredLoadingPage: FC = () => (
  <CenteredPage>
    <CircularProgress />
  </CenteredPage>
)
