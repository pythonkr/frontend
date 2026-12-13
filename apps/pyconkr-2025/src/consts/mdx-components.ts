import { MuiMDXComponents } from '@frontend/common/components/mdx-mui-components'
import { CommonMDXComponents } from '@frontend/common/components/mdx-registry'
import { ShopMDXComponents } from '@frontend/shop/components/mdx-registry'
import { PyConKR2025MobileAccordion, PyConKR2025MobileCover } from '@frontend/site/components/pyconkr2025-mdx'

export const PyConKRMDXComponents = {
  ...MuiMDXComponents,
  ...CommonMDXComponents,
  Common__Components__MDX__MobileAccordion: PyConKR2025MobileAccordion,
  Common__Components__MDX__MobileCover: PyConKR2025MobileCover,
  ...ShopMDXComponents,
}
