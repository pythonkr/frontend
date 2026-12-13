import { Close, Visibility } from '@mui/icons-material'
import { Box, Button, Chip, CircularProgress, IconButton, Stack, TextField, Typography } from '@mui/material'
import { type FC, useState } from 'react'

import { useBackendAdminClient, useRenderTemplateMutation } from '@frontend/common/hooks/useAdminAPI'

const isValidJson = (s: string): boolean => {
  if (!s.trim()) return true
  try {
    JSON.parse(s)
    return true
  } catch {
    return false
  }
}

export const NotificationPageHeader: FC<{ title: string; onClose: () => void }> = ({ title, onClose }) => (
  <Stack
    direction="row"
    sx={{
      justifyContent: 'space-between',
    }}>
    <Typography variant="h5">{title}</Typography>
    <IconButton onClick={onClose} children={<Close />} />
  </Stack>
)

export const TemplateVariables: FC<{ variables?: string[] }> = ({ variables }) =>
  variables && variables.length > 0 ? (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        템플릿 변수
      </Typography>
      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        sx={{
          flexWrap: 'wrap',
        }}>
        {variables.map((v) => (
          <Chip key={v} label={v} size="small" />
        ))}
      </Stack>
    </Box>
  ) : null

type TemplatePreviewProps = {
  app: string
  resource: string
  id: string
  frameTitle: string
  frameHeight: number
  idleHint?: string
}

export const TemplatePreview: FC<TemplatePreviewProps> = ({
  app,
  resource,
  id,
  frameTitle,
  frameHeight,
  idleHint = '미리보기 갱신 버튼을 눌러주세요.',
}) => {
  const backendAdminClient = useBackendAdminClient()
  const renderMutation = useRenderTemplateMutation(backendAdminClient, app, resource)
  const [contextJson, setContextJson] = useState('{}')
  const jsonValid = isValidJson(contextJson)

  const handlePreview = () => {
    if (renderMutation.isPending || !jsonValid) return
    const context = contextJson.trim() ? (JSON.parse(contextJson) as Record<string, unknown>) : {}
    renderMutation.mutate({ id, context })
  }

  return (
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 1 }}>
        미리보기
      </Typography>
      <Stack spacing={2}>
        <TextField
          label="context (JSON)"
          value={contextJson}
          onChange={(e) => setContextJson(e.target.value)}
          error={!jsonValid}
          helperText={jsonValid ? '예: {"name": "홍길동"}' : '유효한 JSON이 아닙니다.'}
          multiline
          minRows={3}
          fullWidth
        />
        <Button variant="outlined" startIcon={<Visibility />} onClick={handlePreview} disabled={renderMutation.isPending || !jsonValid}>
          미리보기 갱신
        </Button>
        {renderMutation.isPending ? (
          <CircularProgress size={20} />
        ) : renderMutation.error ? (
          <Typography color="error">미리보기를 불러오지 못했습니다.</Typography>
        ) : renderMutation.data ? (
          <iframe
            srcDoc={renderMutation.data}
            style={{ width: '100%', height: frameHeight, border: '1px solid #ccc', borderRadius: 4 }}
            title={frameTitle}
          />
        ) : (
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
            }}>
            {idleHint}
          </Typography>
        )}
      </Stack>
    </Box>
  )
}
