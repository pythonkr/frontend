import { Table, TableBody } from '@mui/material'
import type { FC } from 'react'

import { InfoRow, InfoTitleRow } from '@frontend/shop/components/common/info-table'
import { useShopTranslation } from '@frontend/shop/locales'
import type { TicketInfo } from '@frontend/shop/schemas'

// 티켓 참가자 정보 읽기 전용 표. 장바구니 / 주문 내역에서 공용.
export const TicketInfoDisplay: FC<{ ticketInfo: TicketInfo }> = ({ ticketInfo }) => {
  const { t } = useShopTranslation()

  return (
    <>
      <Table size="small">
        <TableBody>
          <InfoTitleRow title={t('ticketInfo.title')} />
          <InfoRow label={t('ticketInfo.name')} value={ticketInfo.name} labelSx={{ width: '30%' }} />
          <InfoRow label={t('ticketInfo.organization')} value={ticketInfo.organization || 'N/A'} />
          <InfoRow label={t('ticketInfo.email')} value={ticketInfo.email} />
          <InfoRow label={t('ticketInfo.phone')} value={ticketInfo.phone} />
          {ticketInfo.contribution_message && (
            <InfoRow label={t('ticketInfo.contribution')} value={ticketInfo.contribution_message} valueSx={{ whiteSpace: 'pre-line' }} />
          )}
        </TableBody>
      </Table>
      <br />
    </>
  )
}
