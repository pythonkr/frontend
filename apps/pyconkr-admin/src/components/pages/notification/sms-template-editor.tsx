import { Add, Close, Save, Visibility } from '@mui/icons-material'
import { Box, Button, Chip, CircularProgress, IconButton, Stack, TextField, Typography } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { type FC, useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import { BackendAdminSignInGuard } from '@apps/pyconkr-admin/components/elements/admin-signin-guard'
import { ErrorFallback } from '@apps/pyconkr-admin/components/elements/error-fallback'
import { addErrorSnackbar, addSnackbar } from '@apps/pyconkr-admin/utils/snackbar'
import {
  useBackendAdminClient,
  useCreateMutation,
  useRenderTemplateMutation,
  useRetrieveQuery,
  useUpdateMutation,
} from '@frontend/common/hooks/useAdminAPI'

const APP = 'notification'
const RESOURCE = 'nhncloudsmsnotificationtemplate'

type SMSTemplateFormData = {
  code: string
  title: string
  description: string
  data: string
  sent_from: string
}

type SMSTemplateSchema = SMSTemplateFormData & {
  id: string
  created_at: string
  created_by: string | null
  updated_at: string
  updated_by: string | null
  deleted_at: string | null
  deleted_by: string | null
  str_repr: string
  template_variables: string[]
}

const isValidJson = (s: string): boolean => {
  if (!s.trim()) return true
  try {
    JSON.parse(s)
    return true
  } catch {
    return false
  }
}

// 백엔드는 data의 렌더 결과를 그대로 발송 payload로 쓰므로 body를 가진 JSON object여야 합니다.
const validateTemplateData = (s: string): string | null => {
  let parsed: unknown
  try {
    parsed = JSON.parse(s)
  } catch {
    return '올바른 JSON이 아닙니다.'
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return 'JSON object여야 합니다.'
  if (!(parsed as { body?: unknown }).body) return 'body가 비어 있습니다.'
  return null
}

const InnerAdminSMSTemplateEditor: FC = ErrorBoundary.with(
  { fallback: ErrorFallback },
  Suspense.with({ fallback: <CircularProgress /> }, () => {
    const navigate = useNavigate()
    const { id } = useParams<{ id?: string }>()
    const backendAdminClient = useBackendAdminClient()
    const { data: retrievedData } = useRetrieveQuery<SMSTemplateSchema>(backendAdminClient, APP, RESOURCE, id || '')

    const [formData, setFormData] = useState<SMSTemplateFormData>(() => ({
      code: retrievedData?.code ?? '',
      title: retrievedData?.title ?? '',
      description: retrievedData?.description ?? '',
      data: retrievedData?.data ?? '',
      sent_from: retrievedData?.sent_from ?? '',
    }))
    const [contextJson, setContextJson] = useState('{}')

    const createMutation = useCreateMutation<SMSTemplateFormData>(backendAdminClient, APP, RESOURCE)
    const updateMutation = useUpdateMutation<SMSTemplateFormData>(backendAdminClient, APP, RESOURCE, id || '')
    const renderMutation = useRenderTemplateMutation(backendAdminClient, APP, RESOURCE)

    const setField = <K extends keyof SMSTemplateFormData>(key: K, value: SMSTemplateFormData[K]) => setFormData((p) => ({ ...p, [key]: value }))
    const onClose = () => void navigate(`/${APP}/${RESOURCE}`)

    const isPending = createMutation.isPending || updateMutation.isPending
    const jsonValid = isValidJson(contextJson)
    const dataError = validateTemplateData(formData.data)

    const handleSubmit = () => {
      if (isPending) return
      if (dataError) {
        addSnackbar(`data: ${dataError}`, 'error')
        return
      }
      if (id) {
        updateMutation.mutate(formData, {
          onSuccess: () => addSnackbar('수정했습니다.', 'success'),
          onError: addErrorSnackbar,
        })
      } else {
        createMutation.mutate(formData, {
          onSuccess: (data) => {
            addSnackbar('생성했습니다.', 'success')
            const newId = (data as SMSTemplateFormData & { id?: string }).id
            if (newId) void navigate(`/${APP}/${RESOURCE}/${newId}`)
          },
          onError: addErrorSnackbar,
        })
      }
    }

    const handlePreview = () => {
      if (!id || renderMutation.isPending || !jsonValid) return
      const context = contextJson.trim() ? (JSON.parse(contextJson) as Record<string, unknown>) : {}
      renderMutation.mutate({ id, context })
    }

    const title = `${APP.toUpperCase()} > ${RESOURCE.toUpperCase()} > ${id ? '편집: ' + id : '새 객체 추가'}`

    return (
      <Box sx={{ flexGrow: 1, width: '100%', minHeight: '100%' }}>
        <Stack
          direction="row"
          sx={{
            justifyContent: 'space-between',
          }}>
          <Typography variant="h5">{title}</Typography>
          <IconButton onClick={onClose} children={<Close />} />
        </Stack>
        <Stack spacing={2} sx={{ my: 2 }}>
          <TextField label="code" value={formData.code} onChange={(e) => setField('code', e.target.value)} fullWidth />
          <TextField label="title" value={formData.title} onChange={(e) => setField('title', e.target.value)} fullWidth />
          <TextField
            label="description"
            value={formData.description}
            onChange={(e) => setField('description', e.target.value)}
            multiline
            minRows={2}
            fullWidth
          />
          <TextField
            label="sent_from"
            value={formData.sent_from}
            onChange={(e) => setField('sent_from', e.target.value)}
            helperText="발신 휴대폰번호 (최대 13자)"
            fullWidth
            slotProps={{
              htmlInput: { maxLength: 13 },
            }}
          />
          <TextField
            label="data"
            value={formData.data}
            onChange={(e) => setField('data', e.target.value)}
            error={!!dataError}
            helperText={
              dataError
                ? dataError
                : `{"body": "..."} 형식의 JSON (MMS는 "title" 추가). 변수는 {{ name }} 형식으로 사용. 현재 ${formData.data.length}자.`
            }
            multiline
            minRows={4}
            fullWidth
          />

          {retrievedData && retrievedData.template_variables.length > 0 && (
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
                {retrievedData.template_variables.map((v) => (
                  <Chip key={v} label={v} size="small" />
                ))}
              </Stack>
            </Box>
          )}

          {id && (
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
                    style={{ width: '100%', height: 300, border: '1px solid #ccc', borderRadius: 4 }}
                    title="SMS 템플릿 미리보기"
                  />
                ) : (
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.secondary',
                    }}>
                    미리보기 갱신 버튼을 눌러주세요.
                  </Typography>
                )}
              </Stack>
            </Box>
          )}
        </Stack>
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'flex-end' }}>
          <Button variant="contained" color="primary" onClick={handleSubmit} disabled={isPending} startIcon={id ? <Save /> : <Add />}>
            {id ? '수정' : '새 객체 추가'}
          </Button>
        </Stack>
      </Box>
    )
  })
)

export const AdminSMSTemplateEditor: FC = () => (
  <BackendAdminSignInGuard>
    <InnerAdminSMSTemplateEditor />
  </BackendAdminSignInGuard>
)
