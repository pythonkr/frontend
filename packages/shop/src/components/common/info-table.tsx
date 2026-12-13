import { type SxProps, TableCell, TableRow, type Theme } from '@mui/material'
import type { FC, ReactNode } from 'react'

/** 2열 정보 표의 가운데 정렬 굵은 제목 행. */
export const InfoTitleRow: FC<{ title: ReactNode }> = ({ title }) => (
  <TableRow>
    <TableCell colSpan={2} align="center" sx={{ fontWeight: 'bold' }} children={title} />
  </TableRow>
)

export const InfoRow: FC<{ label: ReactNode; value: ReactNode; labelSx?: SxProps<Theme>; valueSx?: SxProps<Theme> }> = ({
  label,
  value,
  labelSx,
  valueSx,
}) => (
  <TableRow>
    <TableCell sx={labelSx} children={label} />
    <TableCell sx={valueSx} children={value} />
  </TableRow>
)
