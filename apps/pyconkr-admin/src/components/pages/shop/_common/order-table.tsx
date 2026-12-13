import { Chip, Table, TableBody, TableCell, TableHead, TableRow, type TableProps } from '@mui/material'
import type { FC } from 'react'
import { Link } from 'react-router'

import { formatPrice } from '@apps/pyconkr-admin/components/pages/shop/_common/format'
import { PAYMENT_STATUS_LABEL } from '@apps/pyconkr-admin/components/pages/shop/_common/status-labels'
import type { OrderListAdmin } from '@apps/pyconkr-admin/components/pages/shop/order/types'

export type OrderTableRow = Pick<
  OrderListAdmin,
  'id' | 'str_repr' | 'name_ko' | 'current_status' | 'current_paid_price' | 'first_paid_at' | 'created_at'
> &
  Partial<Pick<OrderListAdmin, 'user'>>

type OrderTableProps = {
  orders: OrderTableRow[]
  emptyText: string
  showUser?: boolean
  size?: TableProps['size']
}

export const OrderTable: FC<OrderTableProps> = ({ orders, emptyText, showUser = false, size }) => (
  <Table size={size}>
    <TableHead>
      <TableRow>
        <TableCell sx={{ width: showUser ? '12%' : '15%' }}>주문 ID</TableCell>
        {showUser && <TableCell>사용자</TableCell>}
        <TableCell>이름</TableCell>
        <TableCell>상태</TableCell>
        <TableCell align="right">결제액</TableCell>
        <TableCell>결제일</TableCell>
        <TableCell>생성일</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {orders.length === 0 && (
        <TableRow>
          <TableCell colSpan={showUser ? 7 : 6} align="center" sx={{ color: 'text.secondary' }}>
            {emptyText}
          </TableCell>
        </TableRow>
      )}
      {orders.map((order) => {
        const status = PAYMENT_STATUS_LABEL[order.current_status] ?? { label: order.current_status, color: 'default' as const }
        return (
          <TableRow key={order.id} hover>
            <TableCell>
              <Link to={`/shop/order/${order.id}`}>
                <code>{order.id.slice(0, 8)}</code>
              </Link>
            </TableCell>
            {showUser && <TableCell>{order.user?.email ?? '—'}</TableCell>}
            <TableCell>{order.name_ko || order.str_repr}</TableCell>
            <TableCell>
              <Chip label={status.label} size="small" color={status.color} />
            </TableCell>
            <TableCell align="right">{formatPrice(order.current_paid_price)}</TableCell>
            <TableCell>{order.first_paid_at ? new Date(order.first_paid_at).toLocaleString() : '—'}</TableCell>
            <TableCell>{new Date(order.created_at).toLocaleString()}</TableCell>
          </TableRow>
        )
      })}
    </TableBody>
  </Table>
)
