import styled from '@emotion/styled'

import { MobileFooterContent } from '@frontend/site/components/footer'
import { useAppContext } from '@frontend/site/contexts/app-context'

export default function MobileFooter() {
  const { language } = useAppContext()

  const title = language === 'ko' ? 'Weave with Python, 파이콘 한국 2025' : 'Weave with Python, Pycon KR 2025'
  const committeeTitle =
    language === 'ko'
      ? '파이콘 한국 2025는 파이콘 한국 준비위원회가 만들고 있습니다'
      : 'PyCon Korea 2025 is organized by the PyCon Korea Organizing Committee'

  return (
    <FooterContainer>
      <MobileFooterContent title={title} committeeTitle={committeeTitle} />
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
