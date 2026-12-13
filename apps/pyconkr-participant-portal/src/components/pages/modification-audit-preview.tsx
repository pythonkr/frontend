import { Card, CardContent, type Palette, type PaletteColor, styled, Typography } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import type { FC, ReactNode } from 'react'
import { Navigate, useParams } from 'react-router'
import { isArray, isEmpty } from 'remeda'

import { ErrorPage } from '@apps/pyconkr-participant-portal/components/elements/error-page'
import { LoadingPage } from '@apps/pyconkr-participant-portal/components/elements/loading-page'
import { SignInGuard } from '@apps/pyconkr-participant-portal/components/elements/signin-guard'
import { Page } from '@apps/pyconkr-participant-portal/components/page'
import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'
import { useModificationAuditPreviewQuery, useParticipantPortalClient } from '@frontend/common/hooks/useParticipantPortalAPI'

import { ProfileEditorForm, type ProfileSchema } from './profile-editor'
import { SessionEditorForm, type SessionSchema } from './session-editor'

const StyledAlertCard = styled(Card)(({ theme }) => ({
  width: '100%',
  marginBottom: theme.spacing(2),
  '.MuiCardContent-root': {
    '&:last-child': {
      paddingBottom: 'initial',
      padding: theme.spacing(2),
    },
  },
}))

const StyledNoticeHeader: FC<{ pName: keyof Palette; text: ReactNode }> = ({ pName, text }) => (
  <StyledAlertCard sx={(t) => ({ backgroundColor: (t.palette[pName] as PaletteColor).main, color: (t.palette[pName] as PaletteColor).contrastText })}>
    <CardContent>
      <Typography variant="body1" sx={{ fontWeight: 700 }} children={text} />
    </CardContent>
  </StyledAlertCard>
)

type ModificationAuditStatus = 'requested' | 'approved' | 'rejected' | 'cancelled'

type AuditNoticeHeaderProps = {
  audit: {
    status: ModificationAuditStatus
    comments: {
      content: string
      created_by: { is_superuser: boolean }
    }[]
  }
}

const RejectedAuditNoticeHeader: FC<AuditNoticeHeaderProps> = ({ audit }) => {
  const { t } = useAppTranslation()
  const auditRejectedText = t('auditPreview.rejected')

  let body: ReactNode = auditRejectedText
  if (isArray(audit.comments) && !isEmpty(audit.comments.filter((c) => c.created_by.is_superuser))) {
    // 운영자가 쓴 가장 첫번째 코멘트를 반려 사유로 사용
    const rejectedReason = audit.comments.filter((c) => c.created_by.is_superuser)[0].content
    body = (
      <>
        {auditRejectedText + t('auditPreview.rejectReason')}
        <br />
        <pre style={{ whiteSpace: 'pre-wrap' }}>{rejectedReason}</pre>
      </>
    )
  }
  return <StyledNoticeHeader pName="error" text={body} />
}

const AuditNoticeHeader: FC<AuditNoticeHeaderProps> = ({ audit }) => {
  const { t } = useAppTranslation()
  switch (audit.status) {
    case 'approved':
      return <StyledNoticeHeader pName="success" text={t('auditPreview.approved')} />
    case 'requested':
      return <StyledNoticeHeader pName="info" text={t('auditPreview.requested')} />
    case 'rejected':
      return <RejectedAuditNoticeHeader audit={audit} />
    case 'cancelled':
      return <StyledNoticeHeader pName="warning" text={t('auditPreview.cancelled')} />
    default:
      return <StyledAlertCard children={<CardContent children={t('auditPreview.unknown')} />} />
  }
}

export const InnerModificationAuditPreview: FC = () => {
  const { auditId } = useParams<{ auditId?: string }>()
  const participantPortalClient = useParticipantPortalClient()
  const { data: auditData } = useModificationAuditPreviewQuery(participantPortalClient, auditId ?? '')

  if (!auditData) return <Navigate to="/" replace />

  return (
    <Page>
      <AuditNoticeHeader audit={auditData.modification_audit} />
      {auditData.modification_audit.instance_type === 'presentation' && (
        <SessionEditorForm disabled defaultValue={auditData.modified as SessionSchema} />
      )}
      {auditData.modification_audit.instance_type === 'userext' && <ProfileEditorForm disabled defaultValue={auditData.modified as ProfileSchema} />}
    </Page>
  )
}

export const ModificationAuditPreview: FC = ErrorBoundary.with(
  { fallback: ErrorPage },
  Suspense.with({ fallback: <LoadingPage /> }, () => <SignInGuard children={<InnerModificationAuditPreview />} />)
)
