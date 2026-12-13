import { MenuItem } from '@mui/material'

import type { CategoryGroupAdminWithCategories } from '@apps/pyconkr-admin/components/pages/shop/product/types'

/** Select 안에 그대로 펼치는 카테고리 메뉴 항목. 그룹 이름은 고를 수 없는 머리글로 넣는다. */
export const groupedCategoryMenuItems = (groups: CategoryGroupAdminWithCategories[]) =>
  groups.flatMap((group) => [
    <MenuItem key={`group-${group.id}`} disabled sx={{ fontWeight: 600, opacity: '0.8 !important' }}>
      {group.name}
    </MenuItem>,
    ...(group.categories ?? []).map((c) => (
      <MenuItem key={c.id} value={c.id} sx={{ pl: 4 }}>
        {c.name}
      </MenuItem>
    )),
  ])
