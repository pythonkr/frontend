import { Button, Card, CardContent, Stack, styled, Typography } from '@mui/material'
import { type FC, useState } from 'react'
import { Trans } from 'react-i18next'

import { ModificationAuditCancelConfirmDialog } from '@apps/pyconkr-participant-portal/components/dialogs/modification-audit-cancel-confirm'
import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'

const StyledAlertCard = styled(Card)(({ theme }) => ({
  width: '100%',
  backgroundColor: theme.palette.info.light,
  color: theme.palette.info.contrastText,
  marginBottom: theme.spacing(2),
  fontWeight: 500,
}))

export const CurrentlyModAuditInProgress: FC<{ modificationAuditId: string }> = ({ modificationAuditId }) => {
  const { t } = useAppTranslation()
  const [cardState, setCardState] = useState<{ openCancelConfirmDialog: boolean }>({ openCancelConfirmDialog: false })
  const openCancelConfirmDialog = () => setCardState((ps) => ({ ...ps, openCancelConfirmDialog: true }))
  const closeCancelConfirmDialog = () => setCardState((ps) => ({ ...ps, openCancelConfirmDialog: false }))

  return (
    <>
      <ModificationAuditCancelConfirmDialog
        open={cardState.openCancelConfirmDialog}
        onClose={closeCancelConfirmDialog}
        modificationAuditId={modificationAuditId}
      />
      <StyledAlertCard>
        <CardContent>
          <Stack direction="row">
            <Typography variant="body1" sx={{ flexGrow: 1 }}>
              <Trans t={t} i18nKey="auditInProgress.notice" />
            </Typography>
            <Button variant="outlined" color="inherit" onClick={openCancelConfirmDialog} children={t('auditInProgress.cancelRequest')} />
          </Stack>
        </CardContent>
      </StyledAlertCard>
    </>
  )
}
