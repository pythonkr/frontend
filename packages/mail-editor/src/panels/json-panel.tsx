import { Box } from '@mui/material'

import { useDocument } from '@frontend/mail-editor/hooks/use-document'
import { stringifyEmailDocument } from '@frontend/mail-editor/utils/json-io'

export const JsonPanel = () => {
  const doc = useDocument((d) => d)
  return (
    <Box
      component="pre"
      sx={{
        flex: 1,
        m: 0,
        overflow: 'auto',
        background: '#f5f5f5',
        color: '#222',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 12,
        p: 1.5,
        lineHeight: 1.5,
        userSelect: 'text',
      }}>
      {stringifyEmailDocument(doc)}
    </Box>
  )
}
