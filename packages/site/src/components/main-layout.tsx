import styled from '@emotion/styled'
import { Stack } from '@mui/material'
import type { FC, ReactNode } from 'react'
import { Outlet } from 'react-router'

import { SponsorBanner } from '@frontend/site/components/sponsor-banner'
import { useAppContext } from '@frontend/site/contexts/app-context'

type MainLayoutProps = {
  header: ReactNode
  footer: ReactNode
}

export const MainLayout: FC<MainLayoutProps> = ({ header, footer }) => {
  const { shouldShowSponsorBanner } = useAppContext()

  return (
    <Stack sx={{ minHeight: '100dvh' }}>
      {header}
      <MainContent>
        <Outlet />
      </MainContent>
      {shouldShowSponsorBanner && <SponsorBanner />}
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
