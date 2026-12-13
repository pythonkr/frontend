import type { MDXComponents } from 'mdx/types.js'
import { type ComponentProps, type FC, createElement } from 'react'

import { SessionScheduleToggleButton } from '@apps/pyconkr-2026/features/schedule/toggle-schedule-button'
// 후대의 개발자님께 : 컴포넌트 맨 첫글자가 대문자로 시작하지 않으면 JSX 컴포넌트가 아니라 일반 HTML 태그로 인식합니다. 제발 대문자로 시작해주세요.
import PyCon2025HostLogoBig from '@frontend/common/assets/pyconkr2025_hostlogo_big.png'
import PyCon2025HostLogoSmall from '@frontend/common/assets/pyconkr2025_hostlogo_small.png'
import PyCon2025MobileLogoImage from '@frontend/common/assets/pyconkr2025_main_cover_image.png'
import PyCon2025MobileLogoTitle from '@frontend/common/assets/pyconkr2025_main_cover_title.png'
import { LottiePlayer, NetworkLottiePlayer } from '@frontend/common/components'
import {
  Confetti,
  FAQAccordion,
  Map as MDXMap,
  MobileAccordion,
  MobileCover,
  PrimaryStyledDetails,
  PyConKR2026MainCover,
  SecondaryStyledDetails,
  SessionList,
  SessionTimeTable,
  SessionTimeTableTransposed,
  StyledFullWidthButton,
} from '@frontend/common/components/mdx-components'
import { MuiMDXComponents } from '@frontend/common/components/mdx-mui-components'
import type { SessionSchema } from '@frontend/common/schemas/backendAPI'
import { PriceDisplay, ShopContextProvider, SignInGuard, UserSignInAccount, UserSignInMethod } from '@frontend/shop/components/common'
import { CartStatus, OrderList, PatronList, ProductImageCardList, ProductList, UserInfo } from '@frontend/shop/components/features'
const PyConKR2025MobileAccordion: FC<object> = () =>
  createElement(MobileAccordion, {
    marqueeText: 'AUG 15 - 17',
    marqueeLogoSrc: PyCon2025HostLogoSmall,
    hostLogoBigSrc: PyCon2025HostLogoBig,
    venueKo: '서울특별시 중구 필동로 1길 30 동국대학교 신공학관',
    venueEnLines: ['New Engineering Building, Dongguk University', 'Pildong-ro 1-gil, Jung-gu, Seoul, Republic of Korea'],
  })

const PyConKR2025MobileCover: FC<object> = () =>
  createElement(MobileCover, {
    coverImageSrc: PyCon2025MobileLogoImage,
    coverTitleSrc: PyCon2025MobileLogoTitle,
  })

const PyConKR2026SessionList: FC<ComponentProps<typeof SessionList>> = (props) =>
  createElement(SessionList, {
    ...props,
    renderAction: (session: SessionSchema) => createElement(SessionScheduleToggleButton, { session }),
  })

const PyConKRCommonMDXComponents: MDXComponents = {
  Common__Components__Lottie: LottiePlayer,
  Common__Components__NetworkLottie: NetworkLottiePlayer,
  Common__Components__MDX__Confetti: Confetti,
  Common__Components__MDX__PrimaryStyledDetails: PrimaryStyledDetails,
  Common__Components__MDX__SecondaryStyledDetails: SecondaryStyledDetails,
  Common__Components__MDX__Map: MDXMap,
  Common__Components__MDX__FAQAccordion: FAQAccordion,
  Common__Components__MDX__FullWidthStyledButton: StyledFullWidthButton,
  Common__Components__Session__List: PyConKR2026SessionList,
  Common__Components__Session__TimeTable: SessionTimeTable,
  Common__Components__Session__TimeTableTransposed: SessionTimeTableTransposed,
  Common__Components__MDX__MobileAccordion: PyConKR2025MobileAccordion,
  Common__Components__MDX__MobileCover: PyConKR2025MobileCover,
  Common__Components__MDX__PyConKR2026MainCover: PyConKR2026MainCover,
}

const PythonKRShopMDXComponents: MDXComponents = {
  Shop__Common__PriceDisplay: PriceDisplay,
  Shop__Common__SignInGuard: SignInGuard,
  Shop__Common__ContextProvider: ShopContextProvider,
  Shop__Common__UserSignInMethod: UserSignInMethod,
  Shop__Common__UserSignInAccount: UserSignInAccount,
  Shop__Feature__CartStatus: CartStatus,
  Shop__Feature__ProductList: ProductList,
  Shop__Feature__ProductImageCardList: ProductImageCardList,
  Shop__Feature__OrderList: OrderList,
  Shop__Feature__UserInfo: UserInfo,
  Shop__Feature__PatronList: PatronList,
}

export const PyConKRMDXComponents = {
  ...MuiMDXComponents,
  ...PyConKRCommonMDXComponents,
  ...PythonKRShopMDXComponents,
}
