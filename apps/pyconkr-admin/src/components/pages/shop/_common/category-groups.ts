import { useMemo } from 'react'

import type { CategoryGroupAdminWithCategories } from '@apps/pyconkr-admin/components/pages/shop/product/types'
import type { BackendAPIClient } from '@frontend/common/apis/client'
import { useListPaginatedQuery } from '@frontend/common/hooks/useAdminAPI'

/** 필터·카테고리 매핑에 쓰는 전체 카테고리 그룹(카테고리 포함). 페이지 없이 한 번에 받는다. */
export const useCategoryGroups = (client: BackendAPIClient) => {
  const { data } = useListPaginatedQuery<CategoryGroupAdminWithCategories>(client, 'shop', 'categorygroup', { page_size: '200' })
  return useMemo(() => data.results, [data])
}
