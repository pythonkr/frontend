import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { enqueueSnackbar, type OptionsObject } from 'notistack'
import { type FC, type ReactNode, useRef } from 'react'
import { Trans } from 'react-i18next'

import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'
import { BackendAPIClientError } from '@frontend/common/apis'
import { useCancelModificationAuditMutation, useParticipantPortalClient } from '@frontend/common/hooks/useParticipantPortalAPI'

type ModificationAuditCancelConfirmDialogProps = {
  modificationAuditId: string
  open: boolean
  onClose: () => void
}

export const ModificationAuditCancelConfirmDialog: FC<ModificationAuditCancelConfirmDialogProps> = ({ open, onClose, modificationAuditId }) => {
  const reasonInputRef = useRef<HTMLInputElement>(null)
  const { t } = useAppTranslation()
  const participantPortalClient = useParticipantPortalClient()
  const cancelModificationAuditMutation = useCancelModificationAuditMutation(participantPortalClient)

  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  // const reasonStr = language === "ko" ? "철회 사유 (선택)" : "Reason for Withdrawal (Optional)";

  const onClick = () => {
    cancelModificationAuditMutation.mutate(
      {
        id: modificationAuditId,
        reason: reasonInputRef.current?.value || '',
      },
      {
        onSuccess: () => {
          addSnackbar(t('auditCancelDialog.succeeded'), 'success')
          onClose()

          // 수정 요청 철회 후 현재 페이지의 상태를 전부 초기화하기 위해 페이지를 새로고침합니다.
          window.location.reload()
        },
        onError: (error) => {
          console.error('Canceling ModAudit failed:', error)

          let errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.'
          if (error instanceof BackendAPIClientError) errorMessage = error.message

          addSnackbar(errorMessage, 'error')
        },
      }
    )
  }

  const disabled = cancelModificationAuditMutation.isPending

  return (
    <Dialog open={open} maxWidth="sm" fullWidth>
      <DialogTitle children={t('auditCancelDialog.title')} />
      <DialogContent>
        <Typography variant="body1" gutterBottom>
          <Trans
            t={t}
            i18nKey="auditCancelDialog.content"
            components={{ chip: <Chip label={t('auditCancelDialog.chipLabel')} color="error" size="small" /> }}
          />
        </Typography>
        {/* <br />
        <TextField ref={reasonInputRef} disabled={disabled} label={reasonStr} fullWidth variant="filled" /> */}
      </DialogContent>
      <DialogActions>
        <Button disabled={disabled} onClick={onClose} color="error" children={t('actions.cancel')} />
        <Button disabled={disabled} onClick={onClick} color="error" children={t('auditCancelDialog.withdraw')} variant="contained" />
      </DialogActions>
    </Dialog>
  )
}
