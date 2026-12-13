import styled from '@emotion/styled'
import { Stack } from '@mui/material'
import type { FC, ReactNode } from 'react'
import { Outlet } from 'react-router'

import { useAppContext } from '@frontend/site/contexts/app-context'

type MainLayoutProps = {
  header: ReactNode
  footer: ReactNode
  sponsor: ReactNode
}

export const MainLayout: FC<MainLayoutProps> = ({ header, footer, sponsor }) => {
  const { shouldShowSponsorBanner } = useAppContext()

  return (
    <Stack sx={{ minHeight: '100dvh' }}>
      {header}
      <MainContent>
        <Outlet />
      </MainContent>
      {shouldShowSponsorBanner && sponsor}
      {footer}
    </Stack>
  )
}

const MainContent = styled.main`
  flex: 1;

  width: 100%;
  height: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  > * {
    flex-grow: 1;
  }
`
