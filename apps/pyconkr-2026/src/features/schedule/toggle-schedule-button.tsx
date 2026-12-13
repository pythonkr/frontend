import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded'
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded'
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import { enqueueSnackbar } from 'notistack'
import { type FC, useState } from 'react'
import { useNavigate } from 'react-router'

import { useMyScheduleQuery, useToggleMyScheduleMutation } from '@apps/pyconkr-2026/features/schedule/use-my-schedule'
import { useAppTranslation } from '@apps/pyconkr-2026/locales'
import { useBackendClient } from '@frontend/common/hooks/useAPI'
import type { SessionSchema } from '@frontend/common/schemas/backendAPI'
import { useShopClient, useUserStatus } from '@frontend/shop/hooks'

export type ToggleScheduleState = { kind: 'add' } | { kind: 'remove' } | { kind: 'pending'; was: 'add' | 'remove' }

const VIEW = {
  add: { variant: 'contained', Icon: EventAvailableRoundedIcon },
  remove: { variant: 'outlined', Icon: EventBusyRoundedIcon },
} as const

export const ToggleScheduleButton: FC<{ state: ToggleScheduleState; onClick?: () => void }> = ({ state, onClick }) => {
  const { t } = useAppTranslation()
  const pending = state.kind === 'pending'
  const kind = pending ? state.was : state.kind
  const view = VIEW[kind]

  return (
    <Button
      size="small"
      variant={view.variant}
      onClick={onClick}
      disabled={pending}
      startIcon={pending ? <CircularProgress size={16} color="inherit" /> : <view.Icon fontSize="small" />}
      sx={{ minWidth: '4.5rem', fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}
      children={t(`scheduleToggle.button.${kind}`)}
    />
  )
}

export const SessionScheduleToggleButton: FC<{ session: SessionSchema }> = ({ session }) => {
  const { t } = useAppTranslation()
  const navigate = useNavigate()
  const [loginDialogOpen, setLoginDialogOpen] = useState(false)
  const backendClient = useBackendClient()
  const { data: user } = useUserStatus(useShopClient())
  const eventId = session.presentation_type.event.id
  const isAuthenticated = user?.meta.is_authenticated === true
  const { data } = useMyScheduleQuery(backendClient, eventId, isAuthenticated)
  const mutation = useToggleMyScheduleMutation(backendClient, eventId)
  const isSaved = data?.presentation_ids.includes(session.id) ?? false
  const action = isSaved ? 'remove' : 'add'
  const state: ToggleScheduleState = mutation.isPending ? { kind: 'pending', was: mutation.variables?.action ?? action } : { kind: action }

  const handleClick = () => {
    if (!isAuthenticated) {
      setLoginDialogOpen(true)
      return
    }

    mutation.mutate(
      { presentationId: session.id, action },
      {
        onSuccess: () =>
          enqueueSnackbar(action === 'add' ? t('scheduleToggle.added') : t('scheduleToggle.removed'), {
            variant: action === 'add' ? 'success' : 'info',
          }),
        onError: () => enqueueSnackbar(t('scheduleToggle.failed'), { variant: 'error' }),
      }
    )
  }

  return (
    <>
      <ToggleScheduleButton state={state} onClick={handleClick} />
      <Dialog open={loginDialogOpen} onClose={() => setLoginDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle children={t('scheduleToggle.signInRequired')} />
        <DialogContent>
          <DialogContentText children={t('scheduleToggle.signInDescription')} />
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setLoginDialogOpen(false)} children={t('scheduleToggle.cancel')} />
          <Button
            variant="contained"
            onClick={() => {
              setLoginDialogOpen(false)
              void navigate('/account/sign-in')
            }}
            children={t('scheduleToggle.goToSignIn')}
          />
        </DialogActions>
      </Dialog>
    </>
  )
}
