import { CloudUpload, PermMedia } from '@mui/icons-material'
import { Box, Button, Input, Stack, Typography } from '@mui/material'
import type { FC } from 'react'
import { useNavigate } from 'react-router'

import { BackendAdminSignInGuard } from '@apps/pyconkr-admin/components/elements/admin-signin-guard'
import { addErrorSnackbar, addSnackbar } from '@apps/pyconkr-admin/utils/snackbar'
import { useBackendAdminClient, useUploadPublicFileMutation } from '@frontend/common/hooks/useAdminAPI'
import { type FileDropMessages, useFileDropInput } from '@frontend/common/hooks/useFileDropInput'

const isImageOrJsonFile = (file: File) => file.type.startsWith('image/') || file.type === 'application/json'

const FILE_DROP_MESSAGES: FileDropMessages = {
  fileNotSelected: '파일을 선택하지 않았습니다.',
  fileIsEmpty: '파일을 찾을 수 없거나, 파일 크기가 0입니다.',
  fileNotAccepted: '이미지 또는 JSON 파일만 업로드가 가능합니다.',
  fileNotInClipboard: '클립보드에 파일이 없습니다. 파일을 선택해주세요.',
  acceptedFileNotInClipboard: '클립보드에 이미지 또는 JSON 파일이 없습니다. 이미지 또는 JSON 파일을 선택해주세요.',
  fileReadError: '파일을 읽는 중 오류가 발생했습니다.',
  fileInputNotFound: '파일 선택 버튼을 찾을 수 없습니다.',
  fileSelected: (name) => `파일 ${name} 선택 완료`,
}

const InnerPublicFileUploadPage: FC = () => {
  const navigate = useNavigate()
  const backendAdminClient = useBackendAdminClient()
  const uploadPublicFileMutation = useUploadPublicFileMutation(backendAdminClient)
  const { selectedFile, isHovering, openFilePicker, inputProps, dragBoxProps } = useFileDropInput({
    isAcceptable: isImageOrJsonFile,
    messages: FILE_DROP_MESSAGES,
  })

  const onSubmit = () => {
    if (!selectedFile) {
      addSnackbar('파일을 선택해주세요.', 'error')
      return
    }

    uploadPublicFileMutation.mutate(selectedFile, {
      onSuccess: (data) => {
        addSnackbar('파일 업로드 성공', 'success')
        void navigate(`/file/publicfile/${data.id}`)
      },
      onError: (error) => addErrorSnackbar(error),
    })
  }

  return (
    <Stack spacing={2} sx={{ flexGrow: 1, width: '100%', minHeight: '100%' }}>
      <Typography variant="h5" gutterBottom>
        File &gt; PublicFile &gt; 새 파일 업로드
      </Typography>
      <Input {...inputProps} type="file" name="file" sx={{ display: 'none' }} />
      <Button variant="outlined" onClick={openFilePicker} startIcon={<PermMedia />}>
        파일 선택
      </Button>
      <Box
        {...dragBoxProps}
        sx={{
          width: '100%',
          height: '100%',
          p: 2,
          flexGrow: 1,
          border: '2px dashed #ccc',
          borderRadius: '8px',
          backgroundColor: isHovering ? '#f0f0f0' : '#fff',
          transition: 'background-color 0.3s ease-in-out',
        }}>
        위의 버튼을 눌러 사진을 선택하거나,
        <br />
        이 상자에 직접 파일을 드래그 앤 드롭하여 업로드하거나,
        <br />
        또는 <kbd>Ctrl</kbd>+<kbd>V</kbd>로 사진을 붙여넣어 주세요!
        <br />
        <ul>
          <li>이미지와 JSON 파일만 업로드가 가능합니다.</li>
          <li>업로드 후에는 파일을 수정할 수 없습니다.</li>
          <li>파일은 공개적으로 접근 가능한 URL로 제공됩니다.</li>
        </ul>
        현재 선택된 파일 : {(selectedFile && selectedFile.name) || '없음'}
      </Box>
      <Button variant="contained" onClick={onSubmit} disabled={!selectedFile || uploadPublicFileMutation.isPending} startIcon={<CloudUpload />}>
        업로드
      </Button>
    </Stack>
  )
}

export const PublicFileUploadPage: FC = () => (
  <BackendAdminSignInGuard>
    <InnerPublicFileUploadPage />
  </BackendAdminSignInGuard>
)
