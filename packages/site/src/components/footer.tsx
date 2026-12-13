import styled from '@emotion/styled'
import { Article, Email, Facebook, GitHub, Instagram, LinkedIn, OpenInNew, X, YouTube } from '@mui/icons-material'
import { Button } from '@mui/material'
import { type FC, Fragment } from 'react'

import { useEmail } from '@frontend/common/hooks/useEmail'
import FlickrIcon from '@frontend/site/assets/flickr.svg?react'
import { useAppContext } from '@frontend/site/contexts/app-context'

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

const getFooterLinks = (language: 'ko' | 'en') => [
  {
    text: language === 'ko' ? '파이콘 한국 행동 강령(CoC)' : 'PyCon Korea Code of Conduct',
    href: 'https://pythonkr.github.io/pycon-code-of-conduct/ko/coc/a_intent_and_purpose.html',
  },
  { text: language === 'ko' ? '서비스 이용 약관' : 'Terms of Service', href: '/about/terms-of-service' },
  { text: language === 'ko' ? '개인 정보 처리 방침' : 'Privacy Policy', href: '/about/privacy-policy' },
]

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
  const { language } = useAppContext()
  const isKo = language === 'ko'
  const links = getFooterLinks(language)

  return (
    <FooterContent>
      <FooterText>
        <strong>{isKo ? '사단법인 파이썬사용자모임' : 'Python Korea'}</strong>
        <br />
        {isKo ? '서울특별시 강남구 강남대로84길 24-4' : '24-4, Gangnam-daero 84-gil, Gangnam-gu, Seoul, Republic of Korea'}
        <Bar />
        {isKo ? '대표자명 : 배권한' : 'Representative : Kwon-Han Bae'}
        <Bar />
        {isKo
          ? '대표 전화 번호 : 031-261-2203, 010-5298-6622, 010-8259-3013 (문자)'
          : 'Phone Number : 031-261-2203, 010-5298-6622, 010-8259-3013 (SMS)'}
        <Bar />
        {isKo ? '사업자 등록 번호 : 338-82-00046' : 'Business Registration Number : 338-82-00046'}
        <a href="http://www.ftc.go.kr/bizCommPop.do?wrkr_no=3388200046" target="_blank" rel="noreferrer">
          <Button variant="outlined" startIcon={<OpenInNew sx={{ fontSize: '7pt' }} />}>
            {isKo ? '사업자 정보 확인' : 'Check Business Registration Information'}
          </Button>
        </a>
        <br />
        {isKo ? '통신 판매 번호 : 2023-서울강남-03501' : 'Mail Order Sales Registration Number : 2023-SEOUL-GANGNAM-03501'}
        <Bar />
        {isKo ? '호스팅 제공자 : (주) 스마일서브 (iwinv)' : 'Hosting Provider : SMILESERV Co., Ltd. (iwinv)'}
        <Bar />
        {isKo ? '문의: ' : 'Contact: '}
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
      <FooterSlogan>
        {isKo ? `© ${year}, 사단법인 파이썬사용자모임, All rights reserved.` : `© ${year}, Python Korea, All rights reserved.`}
      </FooterSlogan>
    </FooterContent>
  )
}

/** 모바일 푸터 본문. 링크·아이콘 색은 앱 컨테이너의 color를 따른다. */
export const MobileFooterContent: FC<{ title: string; committeeTitle: string }> = ({ title, committeeTitle }) => {
  const { language } = useAppContext()
  const links = getFooterLinks(language)

  return (
    <FooterContent>
      <FooterSlogan>
        <br />
        <FooterBoldText children={title} />
        <br />
        <FooterNormalText children={committeeTitle} />
        <br />
        <FooterNormalText
          children={language === 'ko' ? '파이썬 웹 프레임워크 Django로 만들었습니다' : 'Built with the Django web framework for Python'}
        />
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
