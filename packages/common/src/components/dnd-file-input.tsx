import { Cancel, PermMedia } from '@mui/icons-material'
import { Box, Button, Input, Stack, styled } from '@mui/material'
import { type FC, useMemo } from 'react'

import { type FileDropMessages, useFileDropInput } from '@frontend/common/hooks/useFileDropInput'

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
  language: 'ko' | 'en'
}

export const DndFileInput: FC<DndFileInputProps> = ({ onFileChange, language }) => {
  const selectFileStr = language === 'ko' ? '파일 선택' : 'Select File'
  const resetSelectStr = language === 'ko' ? '파일 선택 초기화' : 'Reset File Selection'
  const messages = useMemo<FileDropMessages>(
    () => ({
      fileNotSelected: language === 'ko' ? '파일을 선택하지 않았습니다.' : 'No file selected.',
      fileNotInClipboard: language === 'ko' ? '클립보드에 파일이 없습니다.' : 'No file in clipboard.',
      acceptedFileNotInClipboard: language === 'ko' ? '클립보드에 이미지 파일이 없습니다.' : 'No image file in clipboard.',
      fileIsEmpty: language === 'ko' ? '파일을 찾을 수 없거나, 파일 크기가 0입니다.' : 'File not found or file is empty.',
      fileNotAccepted: language === 'ko' ? '이미지 파일만 업로드가 가능합니다.' : 'Only image file can be uploaded.',
      fileReadError: language === 'ko' ? '파일을 읽는 중 오류가 발생했습니다.' : 'An error occurred while reading the file.',
      fileInputNotFound: '파일 선택 버튼을 찾을 수 없습니다.',
      fileSelected: (name) => (language === 'ko' ? `파일 ${name} 선택 완료` : `File ${name} selected successfully`),
    }),
    [language]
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
  const content =
    language === 'ko' ? (
      <>
        아래 <kbd children={selectFileStr} /> 버튼을 눌러 사진을 선택하거나,
        <br />
        이 상자에 직접 파일을 드래그 앤 드롭하여 업로드하거나,
        <br />
        또는 <kbd>Ctrl</kbd>+<kbd>V</kbd>로 사진을 붙여넣어 주세요!
        <br />
        <ul>
          <li>이미지 파일만 업로드가 가능합니다.</li>
          <li>업로드 후에는 파일을 수정할 수 없습니다.</li>
          <li>파일은 공개적으로 접근 가능한 URL로 제공됩니다.</li>
        </ul>
        {selectedFilePreview}
        <br />
        현재 선택된 파일 : {(selectedFile && selectedFile.name) || '없음'}
      </>
    ) : (
      <>
        Click the <kbd children={selectFileStr} /> button below to select a photo, or drag and drop a file directly into this box to upload it, or
        paste a photo using <kbd>Ctrl</kbd>+<kbd>V</kbd>!
        <br />
        <ul>
          <li>Only image files can be uploaded.</li>
          <li>You cannot modify the file after uploading.</li>
          <li>The file will be provided as a publicly accessible URL.</li>
        </ul>
        {selectedFilePreview}
        <br />
        Currently selected file: {(selectedFile && selectedFile.name) || 'None'}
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
          children={resetSelectStr}
        />
        <Button
          fullWidth
          disabled={!!selectedFile}
          variant="contained"
          color="info"
          startIcon={<PermMedia />}
          onClick={openFilePicker}
          children={selectFileStr}
        />
      </Stack>
    </Stack>
  )
}
