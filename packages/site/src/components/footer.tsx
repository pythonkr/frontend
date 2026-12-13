import styled from '@emotion/styled'
import { Article, Email, Facebook, GitHub, Instagram, LinkedIn, OpenInNew, X, YouTube } from '@mui/icons-material'
import { Button } from '@mui/material'
import { type FC, Fragment } from 'react'

import { useEmail } from '@frontend/common/hooks/useEmail'
import FlickrIcon from '@frontend/site/assets/flickr.svg?react'
import { useSiteTranslation } from '@frontend/site/locales'

type FooterIconItem = {
  icon: FC<{ width?: number; height?: number }>
  alt: string
  href: string
}

const FOOTER_SOCIAL_ICONS: FooterIconItem[] = [
  { icon: Facebook, alt: 'facebook', href: 'https://www.facebook.com/pyconkorea/' },
  { icon: YouTube, alt: 'YouTube', href: 'https://www.youtube.com/c/PyConKRtube' },
  { icon: X, alt: 'X', href: 'https://x.com/PyConKR' },
  { icon: GitHub, alt: 'github', href: 'https://github.com/pythonkr' },
  { icon: Instagram, alt: 'Instagram', href: 'https://www.instagram.com/pycon_korea/' },
  { icon: LinkedIn, alt: 'LinkedIn', href: 'https://www.linkedin.com/company/pyconkorea/' },
  { icon: Article, alt: 'blog', href: 'https://blog.pycon.kr/' },
  { icon: FlickrIcon, alt: 'Flickr', href: 'https://www.flickr.com/photos/126829363@N08/' },
]

const FOOTER_LINKS = [
  { key: 'codeOfConduct', href: 'https://pythonkr.github.io/pycon-code-of-conduct/ko/coc/a_intent_and_purpose.html' },
  { key: 'termsOfService', href: '/about/terms-of-service' },
  { key: 'privacyPolicy', href: '/about/privacy-policy' },
] as const

const useFooterLinks = () => {
  const { t } = useSiteTranslation()
  return FOOTER_LINKS.map(({ key, href }) => ({ text: t(`footer.links.${key}`), href }))
}

const Bar: FC = () => <div style={{ display: 'inline-block', padding: '0 0.25rem' }}>|</div>

const FooterSocialIcons: FC = () => {
  const { sendEmail } = useEmail()
  return (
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
  )
}

/** 데스크톱 푸터 본문(사업자 정보·약관 링크·SNS·저작권). 배경 등 바깥 컨테이너는 앱이 감싼다. */
export const DesktopFooterContent: FC<{ year: number }> = ({ year }) => {
  const { t } = useSiteTranslation()
  const links = useFooterLinks()

  return (
    <FooterContent>
      <FooterText>
        <strong>{t('footer.organization')}</strong>
        <br />
        {t('footer.address')}
        <Bar />
        {t('footer.representative')}
        <Bar />
        {t('footer.phone')}
        <Bar />
        {t('footer.businessRegistrationNumber')}
        <a href="http://www.ftc.go.kr/bizCommPop.do?wrkr_no=3388200046" target="_blank" rel="noreferrer">
          <Button variant="outlined" startIcon={<OpenInNew sx={{ fontSize: '7pt' }} />}>
            {t('footer.checkBusinessRegistration')}
          </Button>
        </a>
        <br />
        {t('footer.mailOrderSalesNumber')}
        <Bar />
        {t('footer.hostingProvider')}
        <Bar />
        {t('footer.contact')}
        <a href="mailto:pyconkr@pycon.kr">pyconkr@pycon.kr</a>
      </FooterText>
      <FooterLinks>
        {links.map((link, index) => (
          <Fragment key={index}>
            <Link key={link.text} href={link.href}>
              {link.text}
            </Link>
            {index < links.length - 1 && <Separator>|</Separator>}
          </Fragment>
        ))}
      </FooterLinks>
      <FooterSocialIcons />
      <FooterSlogan>{t('footer.copyright', { year })}</FooterSlogan>
    </FooterContent>
  )
}

/** 모바일 푸터 본문. 링크·아이콘 색은 앱 컨테이너의 color를 따른다. */
export const MobileFooterContent: FC<{ title: string; committeeTitle: string }> = ({ title, committeeTitle }) => {
  const { t } = useSiteTranslation()
  const links = useFooterLinks()

  return (
    <FooterContent>
      <FooterSlogan>
        <br />
        <FooterBoldText children={title} />
        <br />
        <FooterNormalText children={committeeTitle} />
        <br />
        <FooterNormalText children={t('footer.builtWithDjango')} />
        <br />
      </FooterSlogan>
      <MobileFooterLinks>
        {links.map((link, index) => (
          <FooterLinkSlogan key={index}>
            <MobileLink href={link.href}>{link.text}</MobileLink>
            {index < links.length - 1 && <MobileSeparator>|</MobileSeparator>}
          </FooterLinkSlogan>
        ))}
      </MobileFooterLinks>
      <FooterSocialIcons />
    </FooterContent>
  )
}

const FooterContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
`

const FooterText = styled.div`
  padding: 0 2rem;
  margin: 0.1rem;

  font-size: 9pt;

  a > button {
    margin-left: 0.25rem;
    padding: 0.05rem 0.25rem;
    font-size: 8pt;
    color: ${({ theme }) => theme.palette.common.white};
    border-color: ${({ theme }) => theme.palette.common.white};

    gap: 0.25rem;

    & span {
      margin-left: -2px;
      margin-right: 0;

      & svg {
        font-size: 12pt !important;
      }
    }
  }

  strong {
    font-size: 12pt;
  }
`

const FooterSlogan = styled.div`
  text-align: center;
`

const FooterBoldText = styled.text`
  font-weight: 600;
`

const FooterNormalText = styled.text`
  font-weight: 400;
`

const FooterLinks = styled.div`
  display: flex;
  align-items: center;
  gap: 0.625rem;
`

const MobileFooterLinks = styled.div`
  display: flex;
  align-items: center;
  gap: 0.3rem;
`

const FooterLinkSlogan = styled.div`
  display: flex;
  gap: 0.3rem;
`

const FooterIcons = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
`

const Link = styled.a`
  color: ${({ theme }) => theme.palette.common.white};
  text-decoration: none;
  &:hover {
    text-decoration: underline;
  }
`

const MobileLink = styled.a`
  text-decoration: none;
  &:hover {
    text-decoration: underline;
  }
`

const Separator = styled.span`
  color: ${({ theme }) => theme.palette.common.white};
  opacity: 0.5;
`

const MobileSeparator = styled.span`
  opacity: 0.5;
  margin: 0.05rem 0;
`

const IconLink = styled.a`
  display: flex;
  align-items: center;
  justify-content: center;

  cursor: pointer;

  &:hover {
    opacity: 0.8;
  }

  img {
    width: 20px;
    height: 20px;
  }
`
