import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material'
import { enqueueSnackbar, type OptionsObject } from 'notistack'
import { type FC, type ReactNode, useState } from 'react'
import { isEmpty, isString } from 'remeda'

import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'
import { BackendAPIClientError } from '@frontend/common/apis'
import { DndFileInput } from '@frontend/common/components'
import { useParticipantPortalClient, useUploadPublicFileMutation } from '@frontend/common/hooks/useParticipantPortalAPI'

type SetUploadedFileAsValueConfirmDialogProps = {
  open: boolean
  closeAll: () => void
  setValueAndCloseAll: () => void
}

const SetUploadedFileAsValueConfirmDialog: FC<SetUploadedFileAsValueConfirmDialogProps> = ({ open, closeAll, setValueAndCloseAll }) => {
  const { t } = useAppTranslation()

  return (
    <Dialog open={open} maxWidth="xs" fullWidth>
      <DialogTitle children={t('fileUpload.completedTitle')} />
      <DialogContent children={t('fileUpload.setAsValueConfirm')} />
      <DialogActions>
        <Button variant="contained" onClick={closeAll} color="error" children={t('fileUpload.no')} />
        <Button variant="contained" onClick={setValueAndCloseAll} children={t('fileUpload.yes')} />
      </DialogActions>
    </Dialog>
  )
}

type PublicFileUploadDialogProps = {
  open: boolean
  onClose: () => void
  setFileIdAsValue?: (fileId: string | null) => void
}

type PublicFileUploadDialogState = {
  selectedFile: File | null
  uploadedFileId: string | null
}

export const PublicFileUploadDialog: FC<PublicFileUploadDialogProps> = ({ open, onClose, setFileIdAsValue }) => {
  const { t } = useAppTranslation()
  const [dialogState, setDialogState] = useState<PublicFileUploadDialogState>({ selectedFile: null, uploadedFileId: null })
  const participantPortalClient = useParticipantPortalClient()
  const uploadPublicFileMutation = useUploadPublicFileMutation(participantPortalClient)

  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  const loading = uploadPublicFileMutation.isPending

  const cleanUpDialogState = () => setDialogState({ selectedFile: null, uploadedFileId: null })
  const setFile = (selectedFile: File | null) => setDialogState((ps) => ({ ...ps, selectedFile }))
  const setFileId = (uploadedFileId: string | null) => setDialogState((ps) => ({ ...ps, uploadedFileId }))

  const uploadFile = async () => {
    if (!dialogState.selectedFile) {
      addSnackbar(t('fileUpload.fileNotSelected'), 'error')
      return
    }

    uploadPublicFileMutation.mutate(dialogState.selectedFile, {
      onSuccess: (data) => setFileId(data.id),
      onError: (error) => {
        console.error('Uploading file failed:', error)

        let errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.'
        if (error instanceof BackendAPIClientError) errorMessage = error.message

        addSnackbar(`${t('fileUpload.uploadFailed')}\n${errorMessage}`, 'error')
      },
    })
  }
  const closeAllDialogs = () => {
    cleanUpDialogState()
    onClose()
  }
  const setValueAndCloseAllDialogs = () => {
    setFileIdAsValue?.(dialogState.uploadedFileId)
    closeAllDialogs()
  }

  return (
    <>
      <SetUploadedFileAsValueConfirmDialog
        open={isString(dialogState.uploadedFileId) && !isEmpty(dialogState.uploadedFileId)}
        closeAll={closeAllDialogs}
        setValueAndCloseAll={setValueAndCloseAllDialogs}
      />
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle children={t('fileUpload.title')} />
        <DialogContent>
          <DndFileInput onFileChange={setFile} />
        </DialogContent>
        <DialogActions>
          <Button variant="contained" loading={loading} children={t('actions.cancel')} color="error" onClick={onClose} />
          <Button
            variant="contained"
            loading={loading}
            children={t('fileUpload.upload')}
            disabled={!dialogState.selectedFile}
            onClick={() => void uploadFile()}
          />
        </DialogActions>
      </Dialog>
    </>
  )
}
