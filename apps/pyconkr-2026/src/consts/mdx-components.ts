import { type ComponentProps, type FC, createElement } from 'react'

import { SessionScheduleToggleButton } from '@apps/pyconkr-2026/features/schedule/toggle-schedule-button'
import { PyConKR2026MainCover, SessionList, SessionTimeTableTransposed } from '@frontend/common/components/mdx-components'
import { MuiMDXComponents } from '@frontend/common/components/mdx-mui-components'
import type { SessionSchema } from '@frontend/common/schemas/backendAPI'
import { PyConKR2025MobileAccordion, PyConKR2025MobileCover } from '@frontend/site/components/pyconkr2025-mdx'
import { SiteCommonMDXComponents, SiteShopMDXComponents } from '@frontend/site/mdx-components'

const PyConKR2026SessionList: FC<ComponentProps<typeof SessionList>> = (props) =>
  createElement(SessionList, {
    ...props,
    renderAction: (session: SessionSchema) => createElement(SessionScheduleToggleButton, { session }),
  })

export const PyConKRMDXComponents = {
  ...MuiMDXComponents,
  ...SiteCommonMDXComponents,
  Common__Components__Session__List: PyConKR2026SessionList,
  Common__Components__Session__TimeTableTransposed: SessionTimeTableTransposed,
  Common__Components__MDX__MobileAccordion: PyConKR2025MobileAccordion,
  Common__Components__MDX__MobileCover: PyConKR2025MobileCover,
  Common__Components__MDX__PyConKR2026MainCover: PyConKR2026MainCover,
  ...SiteShopMDXComponents,
}
