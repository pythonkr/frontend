import { SendAndArchive } from '@mui/icons-material'
import { Box, Button, Divider, type SelectChangeEvent, Stack, TextField, Typography } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { enqueueSnackbar, type OptionsObject } from 'notistack'
import { type FC, type ReactNode, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'

import { SubmitConfirmDialog } from '@apps/pyconkr-participant-portal/components/dialogs/submit-confirm'
import { BlockQuote } from '@apps/pyconkr-participant-portal/components/elements/blockquote'
import { ErrorPage } from '@apps/pyconkr-participant-portal/components/elements/error-page'
import { LoadingPage } from '@apps/pyconkr-participant-portal/components/elements/loading-page'
import { MultiLanguageField, MultiLanguageMarkdownField } from '@apps/pyconkr-participant-portal/components/elements/multilang-field'
import { PublicFileSelector } from '@apps/pyconkr-participant-portal/components/elements/public-file-selector'
import { CurrentlyModAuditInProgress } from '@apps/pyconkr-participant-portal/components/elements/requested-modification-audit-available-header'
import { SignInGuard } from '@apps/pyconkr-participant-portal/components/elements/signin-guard'
import { PrimaryTitle, SecondaryTitle } from '@apps/pyconkr-participant-portal/components/elements/titles'
import { Page } from '@apps/pyconkr-participant-portal/components/page'
import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'
import { BackendAPIClientError } from '@frontend/common/apis'
import { Fieldset } from '@frontend/common/components'
import {
  useParticipantPortalClient,
  useRetrievePresentationQuery,
  useUpdatePresentationMutation,
} from '@frontend/common/hooks/useParticipantPortalAPI'

type SessionUpdateSchema = {
  id: string
  title_ko: string
  title_en: string
  summary_ko: string
  summary_en: string
  description_ko: string
  description_en: string
  slideshow_url: string | null
  image: string | null

  speakers: {
    id: string // UUID of the speaker
    biography_ko: string // Biography in Korean
    biography_en: string // Biography in English
    image: string | null // PK of the speaker's image
  }[]
}

export type SessionSchema = SessionUpdateSchema & {
  speakers: (SessionUpdateSchema['speakers'][number] & {
    user: {
      id: number // UUID of the user
      email: string // Email of the user
      nickname_ko: string | null // Nickname in Korean
      nickname_en: string | null // Nickname in English
    }
  })[]
}

type SessionEditorFormProps = {
  disabled?: boolean
  showSubmitButton?: boolean
  onSubmit?: (session: SessionUpdateSchema) => void
  defaultValue: SessionSchema
}

type SessionEditorFormState = SessionSchema

export const SessionEditorForm: FC<SessionEditorFormProps> = ({ disabled, defaultValue, showSubmitButton, onSubmit }) => {
  const { t } = useAppTranslation()
  const [formState, setFormState] = useState<SessionEditorFormState>(defaultValue)

  const setTitle = (value: string | undefined, lang: 'ko' | 'en') => setFormState((ps) => ({ ...ps, [`title_${lang}`]: value }))
  const setSummary = (value: string | undefined, lang: 'ko' | 'en') => setFormState((ps) => ({ ...ps, [`summary_${lang}`]: value }))
  const setDescription = (value: string | undefined, lang: 'ko' | 'en') => setFormState((ps) => ({ ...ps, [`description_${lang}`]: value }))
  const setSlideshowUrl = (slideshow_url: string) => setFormState((ps) => ({ ...ps, slideshow_url }))
  const setImage = (image: string | null) => setFormState((ps) => ({ ...ps, image }))
  const setSpeakerImage = (image: string | null) => setFormState((ps) => ({ ...ps, speakers: [{ ...speaker, image }] }))
  const setSpeakerBiography = (value: string | undefined, lang: 'ko' | 'en') =>
    setFormState((ps) => ({ ...ps, speakers: [{ ...speaker, [`biography_${lang}`]: value }] }))
  const onImageSelectChange = (e: SelectChangeEvent<string | null>) => setImage(e.target.value)
  const onSpeakerImageSelectChange = (e: SelectChangeEvent<string | null>) => setSpeakerImage(e.target.value)

  const onSubmitButtonClick = () => onSubmit?.(formState)

  // 유저는 하나의 세션에 발표자가 한번만 가능하고, 백엔드에서 본 유저의 세션 발표자 정보만 제공하므로, 첫 번째 발표자 정보를 사용해도 안전합니다.
  const speaker = formState.speakers[0]

  const slideShowStr = t('sessionEditor.slideshowUrl')

  return (
    <>
      <PrimaryTitle variant="h4" children={t('sessionEditor.title')} />
      <Box sx={{ width: '100%', mb: 2, textAlign: 'start' }}>
        <Typography variant="body2" color="textSecondary">
          {t('sessionEditor.sessionGuide')}
          <br />
          {t('sessionEditor.bothLanguagesRecommended')}
        </Typography>
      </Box>
      <Stack spacing={2} sx={{ width: '100%' }}>
        <MultiLanguageField
          label={t('sessionEditor.sessionTitle')}
          value={{ ko: formState.title_ko, en: formState.title_en }}
          onChange={setTitle}
          disabled={disabled}
          fullWidth
        />
        <Fieldset legend={slideShowStr}>
          <BlockQuote>
            <Typography variant="body2" color="textSecondary" children={t('sessionEditor.slideshowUrlDescription')} />
          </BlockQuote>
          <TextField
            label={slideShowStr}
            value={formState.slideshow_url || ''}
            onChange={(e) => setSlideshowUrl(e.target.value)}
            disabled={disabled}
            sx={{ mt: 2 }}
            fullWidth
          />
        </Fieldset>
        <MultiLanguageField
          label={t('sessionEditor.summary')}
          description={t('sessionEditor.summaryDescription')}
          value={{ ko: formState.summary_ko, en: formState.summary_en }}
          onChange={setSummary}
          disabled={disabled}
          multiline
          rows={4}
          fullWidth
        />
        <MultiLanguageMarkdownField
          label={t('sessionEditor.description')}
          description={t('sessionEditor.descriptionDescription')}
          value={{ ko: formState.description_ko, en: formState.description_en }}
          disabled={disabled}
          onChange={setDescription}
        />
        <PublicFileSelector label={t('sessionEditor.sessionImage')} value={formState.image} disabled={disabled} onChange={onImageSelectChange} />
        <Divider />

        <SecondaryTitle variant="h5" children={t('sessionEditor.speakerTitle')} />
        <Box sx={{ width: '100%', mb: 2, textAlign: 'start' }}>
          <Typography variant="body2" color="textSecondary">
            {t('sessionEditor.speakerGuide')}
            <br />
            {t('sessionEditor.bothLanguagesRecommended')}
          </Typography>
        </Box>
        <MultiLanguageField
          label={t('sessionEditor.speakerNickname')}
          description={
            <Stack spacing={1}>
              <Typography variant="body2" color="textSecondary" children={t('sessionEditor.speakerNicknameDescription')} />
              <Link to="/user" children={<Button size="small" variant="contained" children={t('sessionEditor.goToProfileEditor')} />} />
            </Stack>
          }
          // value={{ ko: speaker.user.nickname_ko || "", en: speaker.user.nickname_en || "" }}
          disabled
          fullWidth
        />
        <MultiLanguageMarkdownField
          label={t('sessionEditor.speakerBiography')}
          value={{ ko: speaker.biography_ko || '', en: speaker.biography_en || '' }}
          onChange={setSpeakerBiography}
          disabled={disabled}
          description={t('sessionEditor.speakerBiographyDescription')}
        />
        <PublicFileSelector label={t('sessionEditor.speakerImage')} value={speaker.image} disabled={disabled} onChange={onSpeakerImageSelectChange} />
        {showSubmitButton && (
          <Button
            variant="contained"
            startIcon={<SendAndArchive />}
            onClick={onSubmitButtonClick}
            disabled={disabled}
            children={t('actions.submit')}
          />
        )}
      </Stack>
    </>
  )
}

type SessionEditorState = {
  openSubmitConfirmDialog: boolean
  formData?: SessionUpdateSchema
}

const InnerSessionEditor: FC = () => {
  const { sessionId } = useParams<{ sessionId?: string }>()
  const { t } = useAppTranslation()
  const [editorState, setEditorState] = useState<SessionEditorState>({ openSubmitConfirmDialog: false })
  const participantPortalClient = useParticipantPortalClient()
  const updateSessionMutation = useUpdatePresentationMutation(participantPortalClient)
  const { data: session } = useRetrievePresentationQuery(participantPortalClient, sessionId || '')

  if (!sessionId || !session) return <Navigate to="/" replace />

  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  const openSubmitConfirmDialog = (formData: SessionUpdateSchema) => setEditorState((ps) => ({ ...ps, openSubmitConfirmDialog: true, formData }))
  const closeSubmitConfirmDialog = () => setEditorState((ps) => ({ ...ps, openSubmitConfirmDialog: false }))

  const updateSession = () => {
    if (!editorState.formData) return

    updateSessionMutation.mutate(editorState.formData, {
      onSuccess: () => {
        addSnackbar(t('sessionEditor.submitSucceeded'), 'success')
        closeSubmitConfirmDialog()
      },
      onError: (error) => {
        console.error('Updating session failed:', error)

        let errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.'
        if (error instanceof BackendAPIClientError) errorMessage = error.message

        addSnackbar(errorMessage, 'error')
      },
    })
  }

  const modificationAuditId = session.requested_modification_audit_id || ''
  const formDisabled = session.has_requested_modification_audit || updateSessionMutation.isPending

  return (
    <>
      <SubmitConfirmDialog
        open={editorState.openSubmitConfirmDialog}
        onClose={closeSubmitConfirmDialog}
        onSubmit={updateSession}
        disabled={formDisabled}
      />
      <Page>
        {session.has_requested_modification_audit && <CurrentlyModAuditInProgress modificationAuditId={modificationAuditId} />}
        <SessionEditorForm disabled={formDisabled} defaultValue={session} onSubmit={openSubmitConfirmDialog} showSubmitButton />
      </Page>
    </>
  )
}

export const SessionEditor: FC = ErrorBoundary.with(
  { fallback: ErrorPage },
  Suspense.with({ fallback: <LoadingPage /> }, () => <SignInGuard children={<InnerSessionEditor />} />)
)
