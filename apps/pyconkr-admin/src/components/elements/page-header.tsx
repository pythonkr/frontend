import { Close } from '@mui/icons-material'
import { IconButton, Stack, Typography } from '@mui/material'
import type { FC } from 'react'

/** 편집 화면 상단의 제목과 닫기 버튼(onClose가 있을 때만). */
export const PageHeader: FC<{ title: string; onClose?: () => void }> = ({ title, onClose }) => (
  <Stack
    direction="row"
    sx={{
      justifyContent: 'space-between',
    }}>
    <Typography variant="h5">{title}</Typography>
    {onClose && <IconButton onClick={onClose} children={<Close />} />}
  </Stack>
)
