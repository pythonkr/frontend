import { Box, styled } from '@mui/material'

import { markdownBodyStyle } from '@frontend/common/components/markdown-body-style'

/** 상세 페이지의 MDX 설명 본문 상자. */
export const DescriptionBox = styled(Box)(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(2, 4),

  [theme.breakpoints.down('lg')]: {
    padding: theme.spacing(2),
  },
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1),
  },

  ...markdownBodyStyle(theme),
}))
