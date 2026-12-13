import styled from '@emotion/styled'

import { MobileFooterContent } from '@frontend/site/components/footer'
import { useAppContext } from '@frontend/site/contexts/app-context'

export default function MobileFooter() {
  const { language } = useAppContext()

  const title = language === 'ko' ? '파이콘 한국 2026' : 'PyCon Korea 2026'
  const committeeTitle =
    language === 'ko'
      ? '파이콘 한국 2026은 파이콘 한국 준비위원회가 만들고 있습니다'
      : 'PyCon Korea 2026 is organized by the PyCon Korea Organizing Team'

  return (
    <FooterContainer>
      <MobileFooterContent title={title} committeeTitle={committeeTitle} />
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
  font-size: 0.8rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-height: 16rem;
  padding: 5rem 0 1rem 0;
`
