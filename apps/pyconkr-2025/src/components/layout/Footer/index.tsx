import styled from '@emotion/styled'
import { useMediaQuery, useTheme } from '@mui/material'

import { DesktopFooterContent } from '@frontend/site/components/footer'

import MobileFooter from './Mobile/MobileFooter'

export default function Footer() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  if (isMobile) return <MobileFooter />

  return (
    <FooterContainer>
      <DesktopFooterContent year={2025} />
    </FooterContainer>
  )
}

const FooterContainer = styled.footer`
  background-color: ${({ theme }) => theme.palette.primary.main};
  color: ${({ theme }) => theme.palette.common.white};
  font-size: 0.75rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-height: 16rem;
  padding: 1rem 0;
`
