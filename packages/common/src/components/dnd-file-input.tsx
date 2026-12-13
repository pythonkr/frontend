import { Cancel, PermMedia } from '@mui/icons-material'
import { Box, Button, Input, Stack, styled } from '@mui/material'
import { type FC, useMemo } from 'react'
import { Trans } from 'react-i18next'

import { type FileDropMessages, useFileDropInput } from '@frontend/common/hooks/useFileDropInput'
import { useCommonTranslation } from '@frontend/common/locales'

const isImageFile = (file: File) => file.type.startsWith('image/')

const FileDragBox = styled(Box)<{ isMouseHover?: boolean }>(({ theme, isMouseHover }) => ({
  width: '100%',
  minWidth: '20rem',
  flexGrow: 1,

  padding: theme.spacing(2),

  border: '2px dashed #ccc',
  borderRadius: '0.5rem',
  backgroundColor: isMouseHover ? '#ddd' : '#fff',

  transition: 'background-color 0.3s ease-in-out',
}))

type DndFileInputProps = {
  onFileChange?: (file: File | null) => void
}

export const DndFileInput: FC<DndFileInputProps> = ({ onFileChange }) => {
  const { t } = useCommonTranslation()
  const messages = useMemo<FileDropMessages>(
    () => ({
      fileNotSelected: t('fileInput.fileNotSelected'),
      fileNotInClipboard: t('fileInput.fileNotInClipboard'),
      acceptedFileNotInClipboard: t('fileInput.acceptedFileNotInClipboard'),
      fileIsEmpty: t('fileInput.fileIsEmpty'),
      fileNotAccepted: t('fileInput.fileNotAccepted'),
      fileReadError: t('fileInput.fileReadError'),
      fileSelected: (name) => t('fileInput.fileSelected', { name }),
    }),
    [t]
  )
  const { selectedFile, isHovering, openFilePicker, resetFileSelect, inputProps, dragBoxProps } = useFileDropInput({
    isAcceptable: isImageFile,
    messages,
    onFileChange,
  })

  const selectedFilePreview = selectedFile && (
    <Stack
      sx={{
        justifyContent: 'center',
        alignItems: 'center',
      }}>
      <img src={URL.createObjectURL(selectedFile)} alt="Preview" style={{ maxWidth: '100%' }} />
    </Stack>
  )
  const content = (
    <>
      <Trans t={t} i18nKey="fileInput.guide" components={{ selectButton: <kbd children={t('fileInput.selectFile')} />, kbd: <kbd /> }} />
      <br />
      <ul>
        <li>{t('fileInput.imageOnly')}</li>
        <li>{t('fileInput.notModifiable')}</li>
        <li>{t('fileInput.publicUrl')}</li>
      </ul>
      {selectedFilePreview}
      <br />
      {t('fileInput.currentFile', { name: selectedFile?.name || t('fileInput.noFile') })}
    </>
  )

  return (
    <Stack spacing={2}>
      <Input {...inputProps} type="file" name="file" sx={{ display: 'none' }} />
      <FileDragBox {...dragBoxProps} isMouseHover={isHovering} children={content} />
      <Stack direction="row" spacing={2} sx={{ width: '100%', mb: 2 }}>
        <Button
          fullWidth
          disabled={!selectedFile}
          variant="outlined"
          color="error"
          startIcon={<Cancel />}
          onClick={resetFileSelect}
          children={t('fileInput.resetSelection')}
        />
        <Button
          fullWidth
          disabled={!!selectedFile}
          variant="contained"
          color="info"
          startIcon={<PermMedia />}
          onClick={openFilePicker}
          children={t('fileInput.selectFile')}
        />
      </Stack>
    </Stack>
  )
}
