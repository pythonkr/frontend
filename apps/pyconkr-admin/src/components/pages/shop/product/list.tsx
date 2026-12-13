import { Add, Edit } from '@mui/icons-material'
import {
  Button,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { useMutation } from '@tanstack/react-query'
import { type FC, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { BackendAdminSignInGuard } from '@apps/pyconkr-admin/components/elements/admin-signin-guard'
import { ErrorFallback } from '@apps/pyconkr-admin/components/elements/error-fallback'
import { ListPagination } from '@apps/pyconkr-admin/components/elements/list-pagination'
import { usePaginationParams } from '@apps/pyconkr-admin/components/elements/pagination'
import { DeleteIconButton, EmptyTableRow } from '@apps/pyconkr-admin/components/elements/table-parts'
import { CategoryFilterSelects } from '@apps/pyconkr-admin/components/pages/shop/_common/category-filter'
import { useCategoryGroups } from '@apps/pyconkr-admin/components/pages/shop/_common/category-groups'
import { formatPrice, formatSoldCount } from '@apps/pyconkr-admin/components/pages/shop/_common/format'
import { PRODUCT_STATUS_LABEL } from '@apps/pyconkr-admin/components/pages/shop/_common/status-labels'
import { addErrorSnackbar, addSnackbar } from '@apps/pyconkr-admin/utils/snackbar'
import { useBackendAdminClient, useListPaginatedQuery } from '@frontend/common/hooks/useAdminAPI'

import type { ProductCurrentStatus, ProductListAdmin } from './types'

const formatLeftoverStock = (leftover: number | null | undefined) => {
  if (leftover === null || leftover === undefined) return '무한대'
  return leftover.toLocaleString()
}

type StatusFilter = 'all' | ProductCurrentStatus

const InnerProductList: FC = ErrorBoundary.with(
  { fallback: ErrorFallback },
  Suspense.with({ fallback: <CircularProgress /> }, () => {
    const client = useBackendAdminClient()
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    const nameQuery = searchParams.get('name') ?? ''
    const categoryGroupQuery = searchParams.get('category_group') ?? ''
    const categoryQuery = searchParams.get('category') ?? ''
    const statusQuery = (searchParams.get('status') ?? 'all') as StatusFilter

    const { page, pageSize } = usePaginationParams()

    const apiParams: Record<string, string> = {}
    if (nameQuery.trim()) apiParams.name = nameQuery.trim()
    if (categoryGroupQuery) apiParams.category_group = categoryGroupQuery
    if (categoryQuery) apiParams.category = categoryQuery
    if (statusQuery !== 'all') apiParams.status = statusQuery
    apiParams.page = String(page)
    apiParams.page_size = String(pageSize)

    const productsQuery = useListPaginatedQuery<ProductListAdmin>(client, 'shop', 'product', apiParams)
    const groups = useCategoryGroups(client)

    const products = productsQuery.data.results
    const totalCount = productsQuery.data.count

    const categoryToGroup: Record<string, { groupId: string; groupName: string; categoryName: string }> = useMemo(() => {
      const map: Record<string, { groupId: string; groupName: string; categoryName: string }> = {}
      for (const g of groups) {
        for (const c of g.categories ?? []) {
          map[c.id] = { groupId: g.id, groupName: g.name, categoryName: c.name }
        }
      }
      return map
    }, [groups])

    const updateParam = (key: string, value: string) => {
      const next = new URLSearchParams(searchParams)
      if (value) next.set(key, value)
      else next.delete(key)
      next.delete('page') // 필터가 바뀌면 1페이지로
      setSearchParams(next, { replace: true })
    }

    const deleteMutation = useMutation({
      mutationFn: async (id: string) => client.delete<void>(`v1/admin-api/shop/product/${id}/`),
      onSuccess: () => addSnackbar('상품을 삭제했습니다.', 'success'),
      onError: addErrorSnackbar,
    })

    const handleDelete = (id: string, name: string) => {
      if (window.confirm(`'${name}' 상품을 삭제하시겠습니까?`)) {
        deleteMutation.mutate(id)
      }
    }

    return (
      <Stack sx={{ flexGrow: 1, width: '100%', minHeight: '100%' }} spacing={2}>
        <Stack
          direction="row"
          sx={{
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
          <Typography variant="h5">SHOP &gt; PRODUCTS &gt; 목록</Typography>
          <Button variant="contained" startIcon={<Add />} onClick={() => void navigate('/shop/product/create')}>
            새 상품 추가
          </Button>
        </Stack>

        <Stack
          direction="row"
          spacing={2}
          sx={{
            flexWrap: 'wrap',
            alignItems: 'center',
          }}>
          <TextField size="small" label="이름 검색" value={nameQuery} onChange={(e) => updateParam('name', e.target.value)} sx={{ minWidth: 240 }} />
          <CategoryFilterSelects
            groups={groups}
            groupId={categoryGroupQuery}
            categoryId={categoryQuery}
            onGroupChange={(groupId) => {
              const next = new URLSearchParams(searchParams)
              if (groupId) next.set('category_group', groupId)
              else next.delete('category_group')
              next.delete('category') // 그룹 바꾸면 카테고리 선택 초기화
              next.delete('page') // 필터가 바뀌면 1페이지로
              setSearchParams(next, { replace: true })
            }}
            onCategoryChange={(categoryId) => updateParam('category', categoryId)}
          />
          <Select
            size="small"
            value={statusQuery}
            onChange={(e) => updateParam('status', e.target.value === 'all' ? '' : e.target.value)}
            sx={{ minWidth: 160 }}>
            <MenuItem value="all">전체 상태</MenuItem>
            <MenuItem value="active">노출 중</MenuItem>
            <MenuItem value="out_of_visible_period">노출 기간 아님</MenuItem>
            <MenuItem value="out_of_orderable_period">판매 기간 아님</MenuItem>
          </Select>
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              ml: 'auto',
            }}>
            {totalCount} 건
          </Typography>
        </Stack>

        <Table>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: '30%' }}>이름</TableCell>
              <TableCell>카테고리</TableCell>
              <TableCell align="right">가격</TableCell>
              <TableCell align="right">판매 수량</TableCell>
              <TableCell align="right">판매 가능 재고</TableCell>
              <TableCell>상태</TableCell>
              <TableCell sx={{ width: 120 }}>작업</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {products.length === 0 && <EmptyTableRow colSpan={7}>조건에 맞는 상품이 없습니다.</EmptyTableRow>}
            {products.map((product) => {
              const cat = categoryToGroup[product.category]
              const status = PRODUCT_STATUS_LABEL[product.current_status] ?? { label: product.current_status, color: 'default' as const }
              return (
                <TableRow key={product.id} hover>
                  <TableCell>
                    <Link to={`/shop/product/${product.id}`}>{product.name_ko || product.str_repr}</Link>
                  </TableCell>
                  <TableCell>{cat ? `${cat.groupName} > ${cat.categoryName}` : '—'}</TableCell>
                  <TableCell align="right">{formatPrice(product.price)}</TableCell>
                  <TableCell align="right">{formatSoldCount(product.sold_count)}</TableCell>
                  <TableCell align="right">{formatLeftoverStock(product.leftover_stock)}</TableCell>
                  <TableCell>
                    <Chip label={status.label} size="small" color={status.color} />
                  </TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => void navigate(`/shop/product/${product.id}`)} aria-label="수정">
                      <Edit fontSize="small" />
                    </IconButton>
                    <DeleteIconButton
                      onClick={() => handleDelete(product.id, product.name_ko || product.str_repr)}
                      disabled={deleteMutation.isPending}
                    />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <ListPagination totalCount={totalCount} />
      </Stack>
    )
  })
)

export const ShopProductListPage: FC = () => (
  <BackendAdminSignInGuard>
    <InnerProductList />
  </BackendAdminSignInGuard>
)
