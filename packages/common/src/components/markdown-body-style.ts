import type { Theme } from '@mui/material'

/** MDX 본문(.markdown-body)의 폭·문단 간격·링크 색. extra는 같은 선택자에 앞서 덧붙는다. */
export const markdownBodyStyle = (theme: Theme, extra: Record<string, string> = {}) => ({
  '& .markdown-body': {
    ...extra,
    width: '100%',
    p: { margin: theme.spacing(2, 0) },
    a: { color: theme.palette.primary.main },
  },
})
