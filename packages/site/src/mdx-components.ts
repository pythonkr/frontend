import type { MDXComponents } from 'mdx/types.js'

// 후대의 개발자님께 : 컴포넌트 맨 첫글자가 대문자로 시작하지 않으면 JSX 컴포넌트가 아니라 일반 HTML 태그로 인식합니다. 제발 대문자로 시작해주세요.
import { LottiePlayer, NetworkLottiePlayer } from '@frontend/common/components'
import {
  Confetti,
  FAQAccordion,
  Map as MDXMap,
  PrimaryStyledDetails,
  SecondaryStyledDetails,
  SessionList,
  SessionTimeTable,
  StyledFullWidthButton,
} from '@frontend/common/components/mdx-components'
import { PriceDisplay, ShopContextProvider, SignInGuard, UserSignInAccount, UserSignInMethod } from '@frontend/shop/components/common'
import { CartStatus, OrderList, PatronList, ProductImageCardList, ProductList, UserInfo } from '@frontend/shop/components/features'

// 앱별 레지스트리(PyConKRMDXComponents)가 공통으로 등록하는 컴포넌트. 앱 전용 항목은 각 앱에서 덧붙인다.
export const SiteCommonMDXComponents: MDXComponents = {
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
}

export const SiteShopMDXComponents: MDXComponents = {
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
