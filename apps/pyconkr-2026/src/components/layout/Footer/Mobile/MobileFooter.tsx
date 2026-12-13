import styled from '@emotion/styled'

import { useAppTranslation } from '@apps/pyconkr-2026/locales'
import { MobileFooterContent } from '@frontend/site/components/footer'

export default function MobileFooter() {
  const { t } = useAppTranslation()

  return (
    <FooterContainer>
      <MobileFooterContent title={t('footer.title')} committeeTitle={t('footer.committee')} />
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
