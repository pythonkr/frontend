import { type FC, createElement } from 'react'

import PyCon2025HostLogoBig from '@frontend/common/assets/pyconkr2025_hostlogo_big.png'
import PyCon2025HostLogoSmall from '@frontend/common/assets/pyconkr2025_hostlogo_small.png'
import PyCon2025MobileLogoImage from '@frontend/common/assets/pyconkr2025_main_cover_image.png'
import PyCon2025MobileLogoTitle from '@frontend/common/assets/pyconkr2025_main_cover_title.png'
import { MobileAccordion, MobileCover } from '@frontend/common/components/mdx-components'

export const PyConKR2025MobileAccordion: FC<object> = () =>
  createElement(MobileAccordion, {
    marqueeText: 'AUG 15 - 17',
    marqueeLogoSrc: PyCon2025HostLogoSmall,
    hostLogoBigSrc: PyCon2025HostLogoBig,
    venueKo: '서울특별시 중구 필동로 1길 30 동국대학교 신공학관',
    venueEnLines: ['New Engineering Building, Dongguk University', 'Pildong-ro 1-gil, Jung-gu, Seoul, Republic of Korea'],
  })

export const PyConKR2025MobileCover: FC<object> = () =>
  createElement(MobileCover, {
    coverImageSrc: PyCon2025MobileLogoImage,
    coverTitleSrc: PyCon2025MobileLogoTitle,
  })
