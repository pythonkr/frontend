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

const ApprovedAuditNoticeHeader: FC<AuditNoticeHeaderProps> = () => {
  const { t } = useAppTranslation()
  return <StyledNoticeHeader pName="success" text={t('auditPreview.approved')} />
}

const RequestedAuditNoticeHeader: FC<AuditNoticeHeaderProps> = () => {
  const { t } = useAppTranslation()
  return <StyledNoticeHeader pName="info" text={t('auditPreview.requested')} />
}

const RejectedAuditNoticeHeader: FC<AuditNoticeHeaderProps> = ({ audit }) => {
  const { t } = useAppTranslation()
  const auditRejectedText = t('auditPreview.rejected')
  const rejectReasonIsText = t('auditPreview.rejectReason')

  let body: ReactNode = auditRejectedText
  if (isArray(audit.comments) && !isEmpty(audit.comments.filter((c) => c.created_by.is_superuser))) {
    // 운영자가 쓴 가장 첫번째 코멘트를 반려 사유로 사용
    const rejectedReason = audit.comments.filter((c) => c.created_by.is_superuser)[0].content
    body = (
      <>
        {auditRejectedText + rejectReasonIsText}
        <br />
        <pre style={{ whiteSpace: 'pre-wrap' }}>{rejectedReason}</pre>
      </>
    )
  }
  return <StyledNoticeHeader pName="error" text={body} />
}

const CancelledAuditNoticeHeader: FC<AuditNoticeHeaderProps> = () => {
  const { t } = useAppTranslation()
  return <StyledNoticeHeader pName="warning" text={t('auditPreview.cancelled')} />
}

const AuditNoticeHeader: FC<AuditNoticeHeaderProps> = ({ audit }) => {
  switch (audit.status) {
    case 'approved':
      return <ApprovedAuditNoticeHeader audit={audit} />
    case 'requested':
      return <RequestedAuditNoticeHeader audit={audit} />
    case 'rejected':
      return <RejectedAuditNoticeHeader audit={audit} />
    case 'cancelled':
      return <CancelledAuditNoticeHeader audit={audit} />
    default:
      return <StyledAlertCard children={<CardContent children="알 수 없는 상태입니다." />} />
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
