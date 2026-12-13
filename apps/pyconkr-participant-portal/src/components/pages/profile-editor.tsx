import { SendAndArchive } from '@mui/icons-material'
import { Alert, Button, Link as MuiLink, type SelectChangeEvent, Stack } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { enqueueSnackbar, type OptionsObject } from 'notistack'
import { type FC, type ReactNode, useState } from 'react'
import { Trans } from 'react-i18next'

import { SubmitConfirmDialog } from '@apps/pyconkr-participant-portal/components/dialogs/submit-confirm'
import { ErrorPage } from '@apps/pyconkr-participant-portal/components/elements/error-page'
import { LoadingPage } from '@apps/pyconkr-participant-portal/components/elements/loading-page'
import { MultiLanguageField } from '@apps/pyconkr-participant-portal/components/elements/multilang-field'
import { PublicFileSelector } from '@apps/pyconkr-participant-portal/components/elements/public-file-selector'
import { CurrentlyModAuditInProgress } from '@apps/pyconkr-participant-portal/components/elements/requested-modification-audit-available-header'
import { SignInGuard } from '@apps/pyconkr-participant-portal/components/elements/signin-guard'
import { PrimaryTitle } from '@apps/pyconkr-participant-portal/components/elements/titles'
import { Page } from '@apps/pyconkr-participant-portal/components/page'
import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'
import { BackendAPIClientError } from '@frontend/common/apis'
import { useCommonContext } from '@frontend/common/hooks/useCommonContext'
import { useParticipantPortalClient, useSignedInUserQuery, useUpdateMeMutation } from '@frontend/common/hooks/useParticipantPortalAPI'

export type ProfileSchema = {
  email: string
  nickname_ko: string | null
  nickname_en: string | null
  image: string | null
}

type ProfileEditorState = ProfileSchema & {
  openSubmitConfirmDialog: boolean
}

const DummyProfile: ProfileSchema = {
  email: '',
  nickname_ko: '',
  nickname_en: '',
  image: null,
}

const InnerProfileEditor: FC = () => {
  const { t } = useAppTranslation()
  const { accountsDomain } = useCommonContext()
  const participantPortalClient = useParticipantPortalClient()
  const { data: profile } = useSignedInUserQuery(participantPortalClient)
  const updateMeMutation = useUpdateMeMutation(participantPortalClient)
  const [editorState, setEditorState] = useState<ProfileEditorState>({
    openSubmitConfirmDialog: false,
    ...(profile || DummyProfile),
  })

  const openSubmitConfirmDialog = () => setEditorState((ps) => ({ ...ps, openSubmitConfirmDialog: true }))
  const closeSubmitConfirmDialog = () => setEditorState((ps) => ({ ...ps, openSubmitConfirmDialog: false }))

  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  const setImageId = (image: string | null) => setEditorState((ps) => ({ ...ps, image }))
  const onImageSelectChange = (e: SelectChangeEvent<string | null>) => setImageId(e.target.value)
  const setNickname = (value: string | undefined, lang: 'ko' | 'en') => setEditorState((ps) => ({ ...ps, [`nickname_${lang}`]: value }))

  const updateMe = () => {
    const { nickname_ko, nickname_en, image } = editorState
    updateMeMutation.mutate(
      {
        nickname_ko: nickname_ko || null,
        nickname_en: nickname_en || null,
        image: image || null,
      },
      {
        onSuccess: () => {
          addSnackbar(t('profileEditor.submitSucceeded'), 'success')
          closeSubmitConfirmDialog()
        },
        onError: (error) => {
          console.error('Updating profile failed:', error)

          let errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.'
          if (error instanceof BackendAPIClientError) errorMessage = error.message

          addSnackbar(errorMessage, 'error')
        },
      }
    )
  }

  const modificationAuditId = profile?.requested_modification_audit_id || ''
  const formDisabled = profile?.has_requested_modification_audit || updateMeMutation.isPending

  const accountsLink = accountsDomain ? (
    <MuiLink href={accountsDomain} target="_blank" rel="noopener noreferrer">
      accounts.pycon.kr
    </MuiLink>
  ) : (
    <>accounts.pycon.kr</>
  )

  return (
    <>
      <SubmitConfirmDialog
        open={editorState.openSubmitConfirmDialog}
        onClose={closeSubmitConfirmDialog}
        onSubmit={updateMe}
        disabled={formDisabled}
      />
      <Page>
        {profile?.has_requested_modification_audit && <CurrentlyModAuditInProgress modificationAuditId={modificationAuditId} />}
        <PrimaryTitle variant="h4" children={t('profileEditor.title')} />
        <Stack spacing={2} sx={{ width: '100%', flexGrow: 1 }}>
          <PublicFileSelector label={t('profileEditor.image')} value={editorState.image} onChange={onImageSelectChange} disabled={formDisabled} />
          <MultiLanguageField
            label={t('profileEditor.nickname')}
            value={{
              ko: editorState.nickname_ko || '',
              en: editorState.nickname_en || '',
            }}
            disabled={formDisabled}
            onChange={setNickname}
            description={t('profileEditor.nicknameDescription')}
            name="nickname"
            fullWidth
          />
          <Alert severity="info">
            <Trans t={t} i18nKey="profileEditor.accountNotice" components={{ link: accountsLink }} />
          </Alert>
          <Button
            variant="contained"
            fullWidth
            startIcon={<SendAndArchive />}
            onClick={openSubmitConfirmDialog}
            children={t('actions.submit')}
            disabled={formDisabled}
          />
        </Stack>
      </Page>
    </>
  )
}

export const ProfileEditor: FC = ErrorBoundary.with(
  { fallback: ErrorPage },
  Suspense.with({ fallback: <LoadingPage /> }, () => <SignInGuard children={<InnerProfileEditor />} />)
)

type ProfileEditorFormProps = {
  disabled?: boolean
  showSubmitButton?: boolean
  onSubmit?: (profile: ProfileSchema) => void
  defaultValue: ProfileSchema
}

// TODO: FIXME: 언젠간 위의 ProfileEditor를 아래 ProfileEditorForm에 마이그레이션해야 함
export const ProfileEditorForm: FC<ProfileEditorFormProps> = ({ disabled, defaultValue, showSubmitButton, onSubmit }) => {
  const { t } = useAppTranslation()
  const [formState, setFormState] = useState<ProfileSchema>(defaultValue)
  const setImageId = (image: string | null) => setFormState((ps) => ({ ...ps, image }))
  const onImageSelectChange = (e: SelectChangeEvent<string | null>) => setImageId(e.target.value)
  const setNickname = (value: string | undefined, lang: 'ko' | 'en') => setFormState((ps) => ({ ...ps, [`nickname_${lang}`]: value }))

  const onSubmitClick = () => onSubmit?.(formState)

  return (
    <>
      <PrimaryTitle variant="h4" children={t('profileEditor.title')} />
      <Stack spacing={2} sx={{ width: '100%', flexGrow: 1 }}>
        <PublicFileSelector label={t('profileEditor.image')} value={formState.image} disabled={disabled} onChange={onImageSelectChange} />
        <MultiLanguageField
          label={t('profileEditor.nickname')}
          value={{
            ko: formState.nickname_ko || '',
            en: formState.nickname_en || '',
          }}
          disabled={disabled}
          onChange={setNickname}
          description={t('profileEditor.nicknameDescription')}
          name="nickname"
          fullWidth
        />
        {showSubmitButton && (
          <Button
            variant="contained"
            fullWidth
            startIcon={<SendAndArchive />}
            onClick={onSubmitClick}
            children={t('actions.submit')}
            disabled={disabled}
          />
        )}
      </Stack>
    </>
  )
}
