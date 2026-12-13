import {
  Button,
  FormControlLabel,
  FormGroup,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  styled,
  Switch,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { type CSSProperties, type FC, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { isEmpty } from 'remeda'

import { ErrorPage } from '@apps/pyconkr-participant-portal/components/elements/error-page'
import { LoadingPage } from '@apps/pyconkr-participant-portal/components/elements/loading-page'
import { SignInGuard } from '@apps/pyconkr-participant-portal/components/elements/signin-guard'
import { Page } from '@apps/pyconkr-participant-portal/components/page'
import { useAppTranslation } from '@apps/pyconkr-participant-portal/locales'
import { ko } from '@apps/pyconkr-participant-portal/locales/ko'
import { FallbackImage, Fieldset } from '@frontend/common/components'
import {
  useListPresentationsQuery,
  useModificationAuditsQuery,
  useParticipantPortalClient,
  useSignedInUserQuery,
} from '@frontend/common/hooks/useParticipantPortalAPI'
import { isKeyOf } from '@frontend/common/i18n'

const ProfileImageSize: CSSProperties['width' | 'height'] = '8rem'

const FieldsetContainer = styled(Stack)({
  width: '100%',
  flexWrap: 'wrap',
  flexDirection: 'row',
  gap: '1rem',
})

const ProperWidthFieldset = styled(Fieldset)({
  width: '100%',
  flex: '1 1 450px',
})

const ProfileImageContainer = styled(Stack)({
  alignItems: 'center',
  justifyContent: 'center',

  width: ProfileImageSize,
  minWidth: ProfileImageSize,
  maxWidth: ProfileImageSize,
  height: ProfileImageSize,
  minHeight: ProfileImageSize,
  maxHeight: ProfileImageSize,
})

const ProfileImageStyle: CSSProperties = {
  border: '1px solid #ccc',
  width: '100%',
  height: '100%',
  borderRadius: '50%',
  objectFit: 'cover',
  textAlign: 'center',
}

const ProfileImage = styled(FallbackImage)(ProfileImageStyle)

const ProfileImageFallback: FC = () => {
  const { t } = useAppTranslation()

  return (
    <Stack
      sx={[
        {
          alignItems: 'center',
          justifyContent: 'center',
        },
        ...(Array.isArray(ProfileImageStyle) ? ProfileImageStyle : [ProfileImageStyle]),
      ]}>
      <Typography variant="caption" color="textSecondary">
        {t('home.noProfileImage')}
        <br />
        {t('home.registerProfileImage')}
      </Typography>
    </Stack>
  )
}

type InnerLandingPageState = {
  showAllAudits: boolean
}

const InnerLandingPage: FC = () => {
  const { t } = useAppTranslation()
  const isMobile = useMediaQuery((theme) => theme.breakpoints.down('sm'))
  const participantPortalAPIClient = useParticipantPortalClient()
  const { data: profile } = useSignedInUserQuery(participantPortalAPIClient)
  const { data: audits } = useModificationAuditsQuery(participantPortalAPIClient)
  const { data: sessions } = useListPresentationsQuery(participantPortalAPIClient)

  const ongoingAudits = audits.filter((audit) => audit.status === 'requested')
  const [state, setState] = useState<InnerLandingPageState>({ showAllAudits: isEmpty(ongoingAudits) })

  if (!profile) {
    return (
      <Page>
        <Typography variant="h4" component="h1" gutterBottom>
          {t('home.loginRequired')}
        </Typography>
      </Page>
    )
  }

  const filteredAudits = state.showAllAudits ? audits : ongoingAudits
  const toggleShowAllAudits = () => setState((ps) => ({ ...ps, showAllAudits: !ps.showAllAudits }))

  // 표시 언어의 별칭이 없으면 다른 언어 별칭을, 그것도 없으면 인사말에는 계정명을 쓴다.
  const nickname = profile.nickname || profile.nickname_ko || profile.nickname_en
  // const sponsorsStr = language === "ko" ? "후원사 정보" : "Sponsor information";

  return (
    <Page>
      <Typography variant="h4" component="h1" gutterBottom children={t('home.greeting', { nickname: nickname || profile.username })} />
      <Stack direction="column" sx={{ width: '100%', gap: '1rem' }}>
        <Fieldset legend={t('home.myInfo')} style={{ width: '100%' }}>
          <Stack
            spacing={2}
            sx={{
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
            }}>
            <Stack
              direction={isMobile ? 'column' : 'row'}
              sx={{
                alignItems: 'center',
                width: isMobile ? 'max-content' : '100%',
                gap: '1rem',
              }}>
              <ProfileImageContainer>
                <ProfileImage src={profile.profile_image || ''} alt="Profile Image" errorFallback={<ProfileImageFallback />} />
              </ProfileImageContainer>
              <Stack direction="column" sx={{ gap: '0.5rem', maxWidth: isMobile ? 'max-content' : '100%', flexGrow: isMobile ? 0 : 1 }}>
                <Typography variant="h6" children={t('home.nickname', { nickname: nickname || t('home.nicknameNotSet') })} />
                <Typography variant="body1" children={t('home.username', { username: profile.username })} />
                <Typography variant="body1" children={t('home.email', { email: profile.email })} />
              </Stack>
              <Stack sx={{ width: '100%', maxWidth: '8rem' }}>
                <Button variant="contained" size="small" component={RouterLink} to="/user" children={t('home.editProfile')} />
              </Stack>
            </Stack>
          </Stack>
        </Fieldset>
        <FieldsetContainer>
          <ProperWidthFieldset legend={t('home.audits')}>
            {audits.length !== 0 && (
              <FormGroup>
                <FormControlLabel
                  control={<Switch value={!state.showAllAudits} onChange={toggleShowAllAudits} size="small" />}
                  label={t('home.showOnlyOngoingAudits')}
                  labelPlacement="start"
                />
              </FormGroup>
            )}
            <List>
              {filteredAudits.length > 0 ? (
                filteredAudits.map((audit) => {
                  const navigateTo =
                    audit.status !== 'requested'
                      ? `/modification-audit/${audit.id}`
                      : audit.instance_type === 'presentation'
                        ? `/session/${audit.instance_id}`
                        : `/user`
                  return (
                    <ListItem key={audit.id} disablePadding sx={{ cursor: 'pointer', border: '1px solid #ccc' }}>
                      <ListItemButton
                        component={RouterLink}
                        to={navigateTo}
                        children={
                          <ListItemText
                            primary={audit.str_repr}
                            secondary={
                              isKeyOf(ko.home.auditStatus, audit.status)
                                ? t(`home.auditStatus.${audit.status}`)
                                : t('home.unknownAuditStatus', { status: audit.status })
                            }
                          />
                        }
                      />
                    </ListItem>
                  )
                })
              ) : (
                <ListItem disablePadding sx={{ cursor: 'pointer', border: '1px solid #ccc' }}>
                  <ListItemButton children={<ListItemText primary={state.showAllAudits ? t('home.auditEmpty') : t('home.ongoingAuditEmpty')} />} />
                </ListItem>
              )}
            </List>
          </ProperWidthFieldset>
          {sessions && (
            <ProperWidthFieldset legend={t('home.sessions')}>
              <List>
                {sessions.map((s) => (
                  <ListItem key={s.id} disablePadding sx={{ cursor: 'pointer', border: '1px solid #ccc' }}>
                    <ListItemButton component={RouterLink} to={`/session/${s.id}`} children={<ListItemText primary={s.title} />} />
                  </ListItem>
                ))}
              </List>
            </ProperWidthFieldset>
          )}
          {/* <ProperWidthFieldset legend={sponsorsStr}>
            <List></List>
          </ProperWidthFieldset> */}
        </FieldsetContainer>
      </Stack>
    </Page>
  )
}

export const LandingPage: FC = ErrorBoundary.with(
  { fallback: ErrorPage },
  Suspense.with({ fallback: <LoadingPage /> }, () => <SignInGuard children={<InnerLandingPage />} />)
)
