import { Box, CircularProgress, Stack, TextField } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import type { FC } from 'react'
import { useNavigate, useParams } from 'react-router'

import { BackendAdminSignInGuard } from '@apps/pyconkr-admin/components/elements/admin-signin-guard'
import { ErrorFallback } from '@apps/pyconkr-admin/components/elements/error-fallback'
import { PageHeader } from '@apps/pyconkr-admin/components/elements/page-header'
import { TemplatePreview, TemplateVariables } from '@apps/pyconkr-admin/components/pages/notification/_common/components'
import { useBackendAdminClient, useRetrieveQuery } from '@frontend/common/hooks/useAdminAPI'

const APP = 'notification'
const RESOURCE = 'nhncloudkakaoalimtalknotificationtemplate'

type KakaoAlimTalkTemplateSchema = {
  id: string
  created_at: string
  created_by: string | null
  updated_at: string
  updated_by: string | null
  deleted_at: string | null
  deleted_by: string | null
  str_repr: string
  code: string
  title: string
  description: string
  data: string
  sent_from: string
  template_variables: string[]
}

const InnerAdminKakaoAlimTalkTemplateEditor: FC = ErrorBoundary.with(
  { fallback: ErrorFallback },
  Suspense.with({ fallback: <CircularProgress /> }, () => {
    const navigate = useNavigate()
    const { id } = useParams<{ id?: string }>()
    const backendAdminClient = useBackendAdminClient()
    const { data: retrievedData } = useRetrieveQuery<KakaoAlimTalkTemplateSchema>(backendAdminClient, APP, RESOURCE, id || '')

    const onClose = () => void navigate(`/${APP}/${RESOURCE}`)

    const title = `${APP.toUpperCase()} > ${RESOURCE.toUpperCase()} > ${id ? id : ''}`

    if (!retrievedData) return null

    return (
      <Box sx={{ flexGrow: 1, width: '100%', minHeight: '100%' }}>
        <PageHeader title={title} onClose={onClose} />
        <Stack spacing={2} sx={{ my: 2 }}>
          <TextField label="code" value={retrievedData.code} disabled fullWidth />
          <TextField label="title" value={retrievedData.title} disabled fullWidth />
          <TextField label="description" value={retrievedData.description} disabled multiline minRows={2} fullWidth />
          <TextField label="sent_from" value={retrievedData.sent_from} disabled helperText="NHN Cloud Console에서 관리됩니다." fullWidth />
          <TextField label="data" value={retrievedData.data} disabled multiline minRows={6} fullWidth />

          <TemplateVariables variables={retrievedData?.template_variables} />

          {id && <TemplatePreview resource={RESOURCE} id={id} frameTitle="카카오 알림톡 템플릿 미리보기" frameHeight={400} />}
        </Stack>
      </Box>
    )
  })
)

export const AdminKakaoAlimTalkTemplateEditor: FC = () => (
  <BackendAdminSignInGuard>
    <InnerAdminKakaoAlimTalkTemplateEditor />
  </BackendAdminSignInGuard>
)
