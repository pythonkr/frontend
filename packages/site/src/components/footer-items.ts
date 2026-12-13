import { Article, Facebook, GitHub, Instagram, LinkedIn, X, YouTube } from '@mui/icons-material'
import type { FC } from 'react'

import FlickrIcon from '@frontend/site/assets/flickr.svg?react'

type FooterIconItem = {
  icon: FC<{ width?: number; height?: number }>
  alt: string
  href: string
}

export const FOOTER_SOCIAL_ICONS: FooterIconItem[] = [
  { icon: Facebook, alt: 'facebook', href: 'https://www.facebook.com/pyconkorea/' },
  { icon: YouTube, alt: 'YouTube', href: 'https://www.youtube.com/c/PyConKRtube' },
  { icon: X, alt: 'X', href: 'https://x.com/PyConKR' },
  { icon: GitHub, alt: 'github', href: 'https://github.com/pythonkr' },
  { icon: Instagram, alt: 'Instagram', href: 'https://www.instagram.com/pycon_korea/' },
  { icon: LinkedIn, alt: 'LinkedIn', href: 'https://www.linkedin.com/company/pyconkorea/' },
  { icon: Article, alt: 'blog', href: 'https://blog.pycon.kr/' },
  { icon: FlickrIcon, alt: 'Flickr', href: 'https://www.flickr.com/photos/126829363@N08/' },
]

export const getFooterLinks = (language: 'ko' | 'en') => [
  {
    text: language === 'ko' ? '파이콘 한국 행동 강령(CoC)' : 'PyCon Korea Code of Conduct',
    href: 'https://pythonkr.github.io/pycon-code-of-conduct/ko/coc/a_intent_and_purpose.html',
  },
  { text: language === 'ko' ? '서비스 이용 약관' : 'Terms of Service', href: '/about/terms-of-service' },
  { text: language === 'ko' ? '개인 정보 처리 방침' : 'Privacy Policy', href: '/about/privacy-policy' },
]
