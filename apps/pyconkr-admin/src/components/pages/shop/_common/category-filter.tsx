import { MenuItem, Select } from '@mui/material'
import type { FC } from 'react'

import type { CategoryGroupAdminWithCategories } from '@apps/pyconkr-admin/components/pages/shop/product/types'

type CategoryFilterSelectsProps = {
  groups: CategoryGroupAdminWithCategories[]
  groupId: string
  categoryId: string
  onGroupChange: (groupId: string) => void
  onCategoryChange: (categoryId: string) => void
}

/** 카테고리 그룹 → 카테고리 필터 선택 상자 한 쌍. 그룹을 고르면 그 그룹의 카테고리만 보인다. */
export const CategoryFilterSelects: FC<CategoryFilterSelectsProps> = ({ groups, groupId, categoryId, onGroupChange, onCategoryChange }) => (
  <>
    <Select size="small" value={groupId} onChange={(e) => onGroupChange(e.target.value)} displayEmpty sx={{ minWidth: 200 }}>
      <MenuItem value="">전체 카테고리 그룹</MenuItem>
      {groups.map((g) => (
        <MenuItem key={g.id} value={g.id}>
          {g.name}
        </MenuItem>
      ))}
    </Select>
    <Select size="small" value={categoryId} onChange={(e) => onCategoryChange(e.target.value)} displayEmpty sx={{ minWidth: 200 }}>
      <MenuItem value="">전체 카테고리</MenuItem>
      {(groupId ? groups.filter((g) => g.id === groupId) : groups).flatMap((group) => [
        <MenuItem key={`group-${group.id}`} disabled sx={{ fontWeight: 600, opacity: '0.8 !important' }}>
          {group.name}
        </MenuItem>,
        ...(group.categories ?? []).map((c) => (
          <MenuItem key={c.id} value={c.id} sx={{ pl: 4 }}>
            {c.name}
          </MenuItem>
        )),
      ])}
    </Select>
  </>
)
