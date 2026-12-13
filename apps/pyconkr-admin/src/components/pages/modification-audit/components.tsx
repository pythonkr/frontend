import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Stack,
  styled,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  type TextFieldProps,
  Typography,
} from '@mui/material'
import type { FC, ReactNode } from 'react'
import { isArray, isEmpty } from 'remeda'

import { FallbackImage, Fieldset, MDXRenderer } from '@frontend/common/components'
import { markdownBodyStyle } from '@frontend/common/components/markdown-body-style'
import { useBackendAdminClient, usePublicFileQuery } from '@frontend/common/hooks/useAdminAPI'
import { useCommonContext } from '@frontend/common/hooks/useCommonContext'
type SharedPreviewFieldProps = {
  originalDataset: Record<string, unknown>
  previewDataset: Record<string, unknown>
  name: string
  label: string
}

type PreviewFieldProps = Omit<TextFieldProps, 'value' | 'name' | 'label'> & SharedPreviewFieldProps

const MarkdownContainerBox = styled(Box)(({ theme }) => ({
  width: '100%',
  color: 'black',
  ...markdownBodyStyle(theme),
}))

const MODIFIED_BACKGROUND = 'rgba(255, 255, 0, 0.1)'
const ORIGINAL_BACKGROUND = 'rgba(0, 64, 64, 0.1)'

// 바뀐 값은 펼침 머리에, 기존 값은 펼쳤을 때 보여준다.
const ModifiedValueAccordion: FC<{ modified: ReactNode; original: ReactNode; hint: string }> = ({ modified, original, hint }) => (
  <Box sx={{ my: 1 }}>
    <Accordion>
      <AccordionSummary>
        <Stack
          direction="column"
          sx={{
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            width: '100%',
          }}>
          {modified}
          <Typography variant="caption">{hint}</Typography>
        </Stack>
      </AccordionSummary>
      <AccordionDetails>{original}</AccordionDetails>
    </Accordion>
  </Box>
)

export const PreviewTextField: FC<PreviewFieldProps> = ({ originalDataset, previewDataset, name, ...props }) => {
  const textFieldSx: TextFieldProps['sx'] = {
    '& .MuiInputBase-input, & .Mui-disabled': {
      color: 'black',
      WebkitTextFillColor: 'black',
      '-webkit-text-fill-color': 'black',
    },
  }
  const textFieldProps: TextFieldProps = {
    fullWidth: true,
    disabled: true,
    variant: 'outlined',
    value: previewDataset[name] || '(값 없음)',
    sx: textFieldSx,
    ...props,
  }
  const modifiedTextFieldProps: TextFieldProps = { ...textFieldProps, sx: { ...textFieldSx, backgroundColor: MODIFIED_BACKGROUND } }
  const originalTextFieldProps: TextFieldProps = { ...textFieldProps, sx: { ...textFieldSx, backgroundColor: ORIGINAL_BACKGROUND } }
  const isModified = originalDataset[name] !== previewDataset[name]

  return originalDataset[name] === previewDataset[name] ? (
    <TextField {...textFieldProps} sx={{ ...textFieldSx, my: 1 }} />
  ) : (
    <ModifiedValueAccordion
      modified={<TextField {...(isModified ? modifiedTextFieldProps : textFieldProps)} />}
      original={<TextField {...originalTextFieldProps} value={originalDataset[name] || '(값 없음)'} />}
      hint="기존 값을 보려면 여기를 클릭해주세요."
    />
  )
}

export const PreviewMarkdownField: FC<SharedPreviewFieldProps> = ({ originalDataset, previewDataset, name, label }) => {
  const { baseUrl, mdxComponents } = useCommonContext()
  const renderMarkdown = (dataset: Record<string, unknown>) => (
    <MarkdownContainerBox>
      <MDXRenderer format="md" text={(dataset[name] as string) || '(값 없음)'} baseUrl={baseUrl} mdxComponents={mdxComponents} />
    </MarkdownContainerBox>
  )

  return originalDataset[name] === previewDataset[name] ? (
    <Fieldset legend={label} style={{ width: '100%' }}>
      {renderMarkdown(previewDataset)}
    </Fieldset>
  ) : (
    <ModifiedValueAccordion
      modified={
        <Fieldset legend={label} style={{ width: '100%', backgroundColor: MODIFIED_BACKGROUND }}>
          {renderMarkdown(previewDataset)}
        </Fieldset>
      }
      original={
        <Fieldset legend={label} style={{ backgroundColor: ORIGINAL_BACKGROUND }}>
          {renderMarkdown(originalDataset)}
        </Fieldset>
      }
      hint="기존 값을 보려면 여기를 클릭해주세요."
    />
  )
}

const ImageFallback: FC = () => (
  <Stack sx={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
    <Typography variant="caption" color="textSecondary" children="이미지를 불러오는 중 문제가 발생했습니다." />
  </Stack>
)

const WidthSpecifiedFallbackImage = styled(FallbackImage)({
  maxWidth: '20rem',
  objectFit: 'cover',
})

export const PreviewImageField: FC<SharedPreviewFieldProps> = ({ originalDataset, previewDataset, name, label }) => {
  const backendAdminClient = useBackendAdminClient()
  const oldImgId = (originalDataset[name] as string) || ''
  const newImgId = (previewDataset[name] as string) || ''

  const { data: originalImage } = usePublicFileQuery(backendAdminClient, oldImgId)
  const { data: previewImage } = usePublicFileQuery(backendAdminClient, newImgId)

  const renderImage = (file: string | undefined, emptyText: string) => (
    <Stack
      sx={{
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {file ? (
        <WidthSpecifiedFallbackImage src={file} alt={label} errorFallback={<ImageFallback />} />
      ) : (
        <Typography variant="caption" children={emptyText} />
      )}
    </Stack>
  )

  return originalImage?.id === previewImage?.id ? (
    <Fieldset legend={label} style={{ width: '100%' }}>
      {renderImage(previewImage?.file, '이미지를 지정하지 않았습니다.')}
    </Fieldset>
  ) : (
    <ModifiedValueAccordion
      modified={
        <Fieldset legend={label} style={{ width: '100%', backgroundColor: MODIFIED_BACKGROUND }}>
          {renderImage(previewImage?.file, '새 이미지를 지정하지 않았습니다.')}
        </Fieldset>
      }
      original={
        <Fieldset legend={label} style={{ backgroundColor: ORIGINAL_BACKGROUND }}>
          {renderImage(originalImage?.file, '기존 이미지를 지정하지 않았습니다.')}
        </Fieldset>
      }
      hint="기존 이미지를 보려면 여기를 클릭해주세요."
    />
  )
}

type SimplifiedModificationAudit = {
  id: string
  created_at: string
  created_by: string
  status: string
  comments?: {
    content: string
    created_by: { is_superuser: boolean; nickname: string }
  }[]
}

export const ModificationAuditProperties: FC<{ audit: SimplifiedModificationAudit }> = ({ audit }) => {
  let rejectReason: ReactNode = null
  if (isArray(audit.comments) && !isEmpty(audit.comments.filter((c) => c.created_by.is_superuser))) {
    const comment = audit.comments.filter((c) => c.created_by.is_superuser)[0]
    rejectReason = (
      <>
        <TableRow>
          <TableCell>반려 사유</TableCell>
          <TableCell>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{comment.content}</pre>(by {comment.created_by.nickname})
          </TableCell>
        </TableRow>
      </>
    )
  }

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell>속성</TableCell>
          <TableCell>값</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell>심사 ID</TableCell>
          <TableCell>{audit.id}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>심사 요청 시간</TableCell>
          <TableCell>{new Date(audit.created_at).toLocaleString()}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>심사 요청자</TableCell>
          <TableCell>{audit.created_by}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>심사 상태</TableCell>
          <TableCell>{audit.status}</TableCell>
        </TableRow>
        {rejectReason}
      </TableBody>
    </Table>
  )
}
