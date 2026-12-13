import { AccountCircleOutlined, Google } from '@mui/icons-material'
import { Alert, alpha, Backdrop, Button, type ButtonProps, Link, Stack } from '@mui/material'
import { enqueueSnackbar } from 'notistack'
import { type FC, useEffect, useState } from 'react'
import { Trans } from 'react-i18next'
import { useNavigate } from 'react-router'

import { useBackendClient, useSignInWithSNSMutation, useSocialSessionQuery } from '@frontend/common/hooks/useAPI'
import { useCommonContext } from '@frontend/common/hooks/useCommonContext'
import { useCommonTranslation } from '@frontend/common/locales'
import type { SocialSignInProvider } from '@frontend/common/schemas/backendAPI'

import { DevSetCookieButton } from './dev-set-cookie-button'

type OAuthErrorType = { error: string; errorProcess: string | null }

type SocialSignInPanelProps = {
  dev?: boolean
  maxWidth?: number | string
}

export const SocialSignInPanel: FC<SocialSignInPanelProps> = ({ dev, maxWidth = 400 }) => {
  const navigate = useNavigate()
  const client = useBackendClient()
  const { t } = useCommonTranslation()
  const { accountsDomain, backendApiAbsoluteDomain, backendApiSessionCookieName } = useCommonContext()
  const signInMutation = useSignInWithSNSMutation(client)
  const { data: session } = useSocialSessionQuery(client)
  const [openBackdrop, setOpenBackdrop] = useState(false)
  const [oauthError, setOauthError] = useState<OAuthErrorType | null>(null)

  useEffect(() => {
    if (!session) return
    const username = session.data.user?.username ?? ''
    enqueueSnackbar(t('signIn.alreadySignedIn', { username }), {
      variant: 'success',
      anchorOrigin: { vertical: 'bottom', horizontal: 'center' },
    })
    void navigate('/')
  }, [session, t, navigate])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const error = params.get('error')
    if (!error) return
    setOauthError({ error, errorProcess: params.get('error_process') })
    params.delete('error')
    params.delete('error_process')
    const clean = window.location.pathname + (params.toString() ? `?${params.toString()}` : '')
    window.history.replaceState({}, '', clean)
  }, [])

  const triggerSignIn = (provider: SocialSignInProvider) => {
    setOauthError(null)
    setOpenBackdrop(true)
    signInMutation.mutate({ provider, callback_url: window.location.origin })
  }

  const accountsLink = accountsDomain ? (
    <Link href={accountsDomain} target="_blank" rel="noopener noreferrer">
      accounts.pycon.kr
    </Link>
  ) : (
    <>accounts.pycon.kr</>
  )

  const commonBtnProps: ButtonProps = { variant: 'contained', fullWidth: true, size: 'large', disabled: signInMutation.isPending }
  const commonSx: ButtonProps['sx'] = { textTransform: 'none' }
  const btnProps: ButtonProps[] = [
    {
      children: t('signIn.google'),
      onClick: () => triggerSignIn('google'),
      startIcon: <Google />,
      sx: { ...commonSx, backgroundColor: '#4285F4', color: '#fff' },
    },
    {
      children: t('signIn.naver'),
      onClick: () => triggerSignIn('naver'),
      startIcon: <AccountCircleOutlined />,
      sx: { ...commonSx, backgroundColor: '#03C75A', color: '#fff' },
    },
    {
      children: t('signIn.kakao'),
      onClick: () => triggerSignIn('kakao'),
      startIcon: <AccountCircleOutlined />,
      sx: { ...commonSx, backgroundColor: '#FEE500', color: '#000' },
    },
  ]

  return (
    <>
      <Stack spacing={1.5} sx={{ width: '100%', maxWidth }}>
        {oauthError && (
          <Alert
            severity="error"
            variant="outlined"
            onClose={() => setOauthError(null)}
            sx={{ backgroundColor: (theme) => alpha(theme.palette.error.main, 0.08) }}>
            {t('signIn.failed', {
              error: oauthError.errorProcess ? `${oauthError.error} (${oauthError.errorProcess})` : oauthError.error,
            })}
          </Alert>
        )}
        {dev && (
          <DevSetCookieButton
            backendDomain={backendApiAbsoluteDomain ?? ''}
            cookieName={backendApiSessionCookieName ?? ''}
            cookieValue={client.getSessionId() ?? ''}>
            {t('signIn.syncSessionCookie')}
          </DevSetCookieButton>
        )}
        {btnProps.map((props, index) => (
          <Button key={index} {...commonBtnProps} {...props} />
        ))}
        <Alert severity="info">
          <Trans t={t} i18nKey="signIn.emailNotice" components={{ link: accountsLink }} />
        </Alert>
      </Stack>
      <Backdrop sx={({ zIndex }) => ({ zIndex: zIndex.drawer + 1 })} open={signInMutation.isPending || openBackdrop} />
    </>
  )
}
