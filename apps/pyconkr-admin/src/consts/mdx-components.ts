import { PyConKR2026MainCover, SessionTimeTableTransposed } from '@frontend/common/components/mdx-components'
import { MuiMDXComponents } from '@frontend/common/components/mdx-mui-components'
import { CommonMDXComponents } from '@frontend/common/components/mdx-registry'
import { ShopMDXComponents } from '@frontend/shop/components/mdx-registry'

export const PyConKRMDXComponents = {
  ...MuiMDXComponents,
  ...CommonMDXComponents,
  Common__Components__Session__TimeTableTransposed: SessionTimeTableTransposed,
  Common__Components__MDX__PyConKR2026MainCover: PyConKR2026MainCover,
  ...ShopMDXComponents,
}
