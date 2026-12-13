import type { MDXComponents } from 'mdx/types.js'

import { PriceDisplay, ShopContextProvider, SignInGuard, UserSignInAccount, UserSignInMethod } from '@frontend/shop/components/common'
import { CartStatus, OrderList, PatronList, ProductImageCardList, ProductList, UserInfo } from '@frontend/shop/components/features'

export const ShopMDXComponents: MDXComponents = {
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
