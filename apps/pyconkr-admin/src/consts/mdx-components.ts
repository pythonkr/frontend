import type { MDXComponents } from 'mdx/types.js'

// 후대의 개발자님께 : 컴포넌트 맨 첫글자가 대문자로 시작하지 않으면 JSX 컴포넌트가 아니라 일반 HTML 태그로 인식합니다. 제발 대문자로 시작해주세요.
import { LottiePlayer, NetworkLottiePlayer } from '@frontend/common/components'
import {
  Confetti,
  FAQAccordion,
  Map as MDXMap,
  PrimaryStyledDetails,
  PyConKR2026MainCover,
  SecondaryStyledDetails,
  SessionList,
  SessionTimeTable,
  SessionTimeTableTransposed,
  StyledFullWidthButton,
} from '@frontend/common/components/mdx-components'
import { MuiMDXComponents } from '@frontend/common/components/mdx-mui-components'
import { PriceDisplay, ShopContextProvider, SignInGuard, UserSignInAccount, UserSignInMethod } from '@frontend/shop/components/common'
import { CartStatus, OrderList, PatronList, ProductImageCardList, ProductList, UserInfo } from '@frontend/shop/components/features'

const PyConKRCommonMDXComponents: MDXComponents = {
  Common__Components__Lottie: LottiePlayer,
  Common__Components__NetworkLottie: NetworkLottiePlayer,
  Common__Components__MDX__Confetti: Confetti,
  Common__Components__MDX__PrimaryStyledDetails: PrimaryStyledDetails,
  Common__Components__MDX__SecondaryStyledDetails: SecondaryStyledDetails,
  Common__Components__MDX__Map: MDXMap,
  Common__Components__MDX__FAQAccordion: FAQAccordion,
  Common__Components__MDX__FullWidthStyledButton: StyledFullWidthButton,
  Common__Components__Session__List: SessionList,
  Common__Components__Session__TimeTable: SessionTimeTable,
  Common__Components__Session__TimeTableTransposed: SessionTimeTableTransposed,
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
