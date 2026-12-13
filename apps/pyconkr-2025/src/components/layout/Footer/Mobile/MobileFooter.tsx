import styled from '@emotion/styled'

import { useAppTranslation } from '@apps/pyconkr-2025/locales'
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
  background: linear-gradient(to bottom, #ffffff 0%, #e4fdff 25%, #92c9cc 50%, #5cadb3 75%, #095a5f 100%);
  color: ${({ theme }) => theme.palette.common.white};
  font-size: 0.75rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-height: 16rem;
  padding: 5rem 0 1rem 0;
`
