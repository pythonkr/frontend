import { Delete } from '@mui/icons-material'
import { IconButton, TableCell, TableRow } from '@mui/material'
import type { FC, PropsWithChildren } from 'react'

/** 표에 행이 없을 때 전체 열을 가로지르는 안내 행. */
export const EmptyTableRow: FC<PropsWithChildren<{ colSpan: number }>> = ({ colSpan, children }) => (
  <TableRow>
    <TableCell colSpan={colSpan} align="center" sx={{ color: 'text.secondary' }}>
      {children}
    </TableCell>
  </TableRow>
)

export const DeleteIconButton: FC<{ onClick: () => void; disabled?: boolean; label?: string }> = ({ onClick, disabled, label = '삭제' }) => (
  <IconButton size="small" color="error" onClick={onClick} disabled={disabled} aria-label={label}>
    <Delete fontSize="small" />
  </IconButton>
)
