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
      <DesktopFooterContent year={2026} />
    </FooterContainer>
  )
}

const FooterContainer = styled.footer`
  background: linear-gradient(
    to bottom,
    ${({ theme }) => theme.palette.background.default} 0%,
    ${({ theme }) => theme.palette.background.paper} 25%,
    ${({ theme }) => theme.palette.primary.dark} 75%,
    ${({ theme }) => theme.palette.primary.main} 100%
  );
  color: ${({ theme }) => theme.palette.text.primary};
  font-size: 0.75rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 5rem 0 1rem;
`
