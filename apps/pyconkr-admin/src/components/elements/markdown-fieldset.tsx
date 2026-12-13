import { Box, styled } from '@mui/material'

/** 마크다운 편집기와 미리보기를 나란히 담는 fieldset. */
export const MarkdownFieldset = styled('fieldset')(({ theme }) => ({
  color: theme.palette.text.secondary,
  margin: 0,

  border: `1px solid ${theme.palette.info.main}`,
  borderRadius: theme.shape.borderRadius,
}))

export const MarkdownPreviewBox = styled(Box)(({ theme }) => ({
  width: '50%',
  maxWidth: '50%',

  '& .markdown-body': {
    width: '100%',
    p: { margin: theme.spacing(2, 0) },
    a: { color: theme.palette.primary.main },
  },
}))
