import { Add, Save } from '@mui/icons-material'
import { Box, Button, CircularProgress, Stack, TextField } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { type FC, useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import { BackendAdminSignInGuard } from '@apps/pyconkr-admin/components/elements/admin-signin-guard'
import { ErrorFallback } from '@apps/pyconkr-admin/components/elements/error-fallback'
import { PageHeader } from '@apps/pyconkr-admin/components/elements/page-header'
import { TemplatePreview, TemplateVariables } from '@apps/pyconkr-admin/components/pages/notification/_common/components'
import { textFieldBinder } from '@apps/pyconkr-admin/utils/form'
import { addErrorSnackbar, addSnackbar } from '@apps/pyconkr-admin/utils/snackbar'
import { useBackendAdminClient, useCreateMutation, useRetrieveQuery, useUpdateMutation } from '@frontend/common/hooks/useAdminAPI'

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

    const createMutation = useCreateMutation<SMSTemplateFormData>(backendAdminClient, APP, RESOURCE)
    const updateMutation = useUpdateMutation<SMSTemplateFormData>(backendAdminClient, APP, RESOURCE, id || '')

    const bind = textFieldBinder(formData, setFormData)
    const onClose = () => void navigate(`/${APP}/${RESOURCE}`)

    const isPending = createMutation.isPending || updateMutation.isPending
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

    const title = `${APP.toUpperCase()} > ${RESOURCE.toUpperCase()} > ${id ? '편집: ' + id : '새 객체 추가'}`

    return (
      <Box sx={{ flexGrow: 1, width: '100%', minHeight: '100%' }}>
        <PageHeader title={title} onClose={onClose} />
        <Stack spacing={2} sx={{ my: 2 }}>
          <TextField label="code" {...bind('code')} fullWidth />
          <TextField label="title" {...bind('title')} fullWidth />
          <TextField label="description" {...bind('description')} multiline minRows={2} fullWidth />
          <TextField
            label="sent_from"
            {...bind('sent_from')}
            helperText="발신 휴대폰번호 (최대 13자)"
            fullWidth
            slotProps={{
              htmlInput: { maxLength: 13 },
            }}
          />
          <TextField
            label="data"
            {...bind('data')}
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

          <TemplateVariables variables={retrievedData?.template_variables} />

          {id && <TemplatePreview resource={RESOURCE} id={id} frameTitle="SMS 템플릿 미리보기" frameHeight={300} />}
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
