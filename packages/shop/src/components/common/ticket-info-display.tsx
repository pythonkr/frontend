import { Table, TableBody } from '@mui/material'
import type { FC } from 'react'

import { InfoRow, InfoTitleRow } from '@frontend/shop/components/common/info-table'
import type { TicketInfo } from '@frontend/shop/schemas'
import { getTicketFieldLabels } from '@frontend/shop/utils'

// 티켓 참가자 정보 읽기 전용 표. 장바구니 / 주문 내역에서 공용.
export const TicketInfoDisplay: FC<{ language: 'ko' | 'en'; ticketInfo: TicketInfo }> = ({ language, ticketInfo }) => {
  const labels = getTicketFieldLabels(language)

  return (
    <>
      <Table size="small">
        <TableBody>
          <InfoTitleRow title={labels.title} />
          <InfoRow label={labels.name} value={ticketInfo.name} labelSx={{ width: '30%' }} />
          <InfoRow label={labels.organization} value={ticketInfo.organization || 'N/A'} />
          <InfoRow label={labels.email} value={ticketInfo.email} />
          <InfoRow label={labels.phone} value={ticketInfo.phone} />
          {ticketInfo.contribution_message && (
            <InfoRow label={labels.contribution} value={ticketInfo.contribution_message} valueSx={{ whiteSpace: 'pre-line' }} />
          )}
        </TableBody>
      </Table>
      <br />
    </>
  )
}
