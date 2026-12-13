import { MuiMDXComponents } from '@frontend/common/components/mdx-mui-components'
import { PyConKR2025MobileAccordion, PyConKR2025MobileCover } from '@frontend/site/components/pyconkr2025-mdx'
import { SiteCommonMDXComponents, SiteShopMDXComponents } from '@frontend/site/mdx-components'

export const PyConKRMDXComponents = {
  ...MuiMDXComponents,
  ...SiteCommonMDXComponents,
  Common__Components__MDX__MobileAccordion: PyConKR2025MobileAccordion,
  Common__Components__MDX__MobileCover: PyConKR2025MobileCover,
  ...SiteShopMDXComponents,
}
