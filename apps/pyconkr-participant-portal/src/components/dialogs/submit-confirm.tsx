import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import type { FC } from 'react'
import { Trans } from 'react-i18next'

import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'

type SubmitConfirmDialogProps = {
  open: boolean
  onClose: () => void
  onSubmit: () => void
  disabled?: boolean
}

export const SubmitConfirmDialog: FC<SubmitConfirmDialogProps> = ({ open, onClose, onSubmit, disabled }) => {
  const { t } = useAppTranslation()
  const submitStr = t('actions.submit')

  return (
    <Dialog open={open} maxWidth="sm" fullWidth>
      <DialogTitle children={t('submitConfirm.title')} />
      <DialogContent>
        <Typography variant="body1" gutterBottom>
          <Trans t={t} i18nKey="submitConfirm.content" components={{ chip: <Chip label={submitStr} color="primary" size="small" /> }} />
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button disabled={disabled} onClick={onClose} color="error" children={t('actions.cancel')} />
        <Button disabled={disabled} onClick={onSubmit} color="primary" variant="contained" children={submitStr} />
      </DialogActions>
    </Dialog>
  )
}
