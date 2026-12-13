import styled from '@emotion/styled'
import { Email } from '@mui/icons-material'

import { useEmail } from '@frontend/common/hooks/useEmail'
import { FOOTER_SOCIAL_ICONS, getFooterLinks } from '@frontend/site/components/footer-items'
import { useAppContext } from '@frontend/site/contexts/app-context'

export default function MobileFooter() {
  const { sendEmail } = useEmail()
  const { language } = useAppContext()

  const title = language === 'ko' ? '파이콘 한국 2026' : 'PyCon Korea 2026'
  const committeeTitle =
    language === 'ko'
      ? '파이콘 한국 2026은 파이콘 한국 준비위원회가 만들고 있습니다'
      : 'PyCon Korea 2026 is organized by the PyCon Korea Organizing Team'
  const djangoTitle = language === 'ko' ? '파이썬 웹 프레임워크 Django로 만들었습니다' : 'Built with the Django web framework for Python'

  const links = getFooterLinks(language)

  return (
    <FooterContainer>
      <FooterContent>
        <FooterSlogan>
          <br />
          <FooterBoldText children={title} />
          <br />
          <FooterNormalText children={committeeTitle} />
          <br />
          <FooterNormalText children={djangoTitle} />
          <br />
        </FooterSlogan>
        <FooterLinks>
          {links.map((link, index) => (
            <FooterLinkSlogan key={index}>
              <Link href={link.href}>{link.text}</Link>
              {index < links.length - 1 && <Separator>|</Separator>}
            </FooterLinkSlogan>
          ))}
        </FooterLinks>
        <FooterIcons>
          <IconLink onClick={sendEmail} aria-label="이메일 보내기">
            <Email width={20} height={20} aria-hidden="true" />
          </IconLink>
          {FOOTER_SOCIAL_ICONS.map((icon) => (
            <IconLink key={icon.alt} href={icon.href} target="_blank" rel="noopener noreferrer" aria-label={`${icon.alt}로 이동`}>
              <icon.icon width={20} height={20} aria-hidden="true" />
            </IconLink>
          ))}
        </FooterIcons>
      </FooterContent>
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

const FooterContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
`

const FooterBoldText = styled.text`
  font-weight: 600;
`

const FooterNormalText = styled.text`
  font-weight: 400;
`

const FooterSlogan = styled.div`
  text-align: center;
`

const FooterLinkSlogan = styled.div`
  display: flex;
  gap: 0.3rem;
`

const FooterLinks = styled.div`
  display: flex;
  align-items: center;
  gap: 0.3rem;
`

const FooterIcons = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
`

const Link = styled.a`
  color: ${({ theme }) => theme.palette.text.primary};
  text-decoration: none;
  &:hover {
    text-decoration: underline;
  }
`

const Separator = styled.span`
  color: ${({ theme }) => theme.palette.text.primary};
  opacity: 0.5;
  margin: 0.05rem 0;
`

const IconLink = styled.a`
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: ${({ theme }) => theme.palette.text.primary};

  &:hover {
    opacity: 0.8;
  }

  img {
    width: 20px;
    height: 20px;
  }
`
