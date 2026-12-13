import { CircularProgress } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import type { FC } from 'react'
import { isArray, isEmpty } from 'remeda'

import { useShopClient, useUserStatus } from '@frontend/shop/hooks'
import { useShopTranslation } from '@frontend/shop/locales'

// 번역이 있는 소셜 로그인 제공자. 그 외 제공자는 이름을 그대로 보여준다.
const TRANSLATED_PROVIDERS = ['google', 'kakao', 'naver'] as const
type TranslatedProvider = (typeof TRANSLATED_PROVIDERS)[number]
const isTranslatedProvider = (provider: string): provider is TranslatedProvider => (TRANSLATED_PROVIDERS as readonly string[]).includes(provider)

const ErrorBoundariedText: FC<{ i18nKey: 'userIdent.guest' | 'userIdent.signedOut' }> = ({ i18nKey }) => {
  const { t } = useShopTranslation()
  return t(i18nKey)
}

/**
 * 현재 로그인 방식을 텍스트로 표시한다(예: 구글/카카오/네이버, 계정 로그인).
 * 비로그인 시 '손님'(Guest)을 표시한다.
 * @example <Shop__Common__UserSignInMethod />
 */
export const UserSignInMethod: FC = ErrorBoundary.with(
  { fallback: <ErrorBoundariedText i18nKey="userIdent.guest" /> },
  Suspense.with({ fallback: <CircularProgress /> }, () => {
    const { t } = useShopTranslation()
    const shopAPIClient = useShopClient()
    const { data } = useUserStatus(shopAPIClient)

    const notSignedInStr = t('userIdent.guest')
    const directSignInStr = t('userIdent.directSignIn')

    if (!data?.meta?.is_authenticated) return notSignedInStr
    if (!isArray(data.data.methods) || isEmpty(data.data.methods)) return directSignInStr

    const signInMethod = data.data.methods[0]
    if (signInMethod.method !== 'socialaccount') return signInMethod.method
    return isTranslatedProvider(signInMethod.provider) ? t(`userIdent.providers.${signInMethod.provider}`) : signInMethod.provider
  })
)

/**
 * 현재 로그인한 계정의 이메일을 텍스트로 표시한다.
 * 비로그인 시 '로그아웃됨'(Signed-out)을 표시한다.
 * @example <Shop__Common__UserSignInAccount />
 */
export const UserSignInAccount: FC = ErrorBoundary.with(
  { fallback: <ErrorBoundariedText i18nKey="userIdent.signedOut" /> },
  Suspense.with({ fallback: <CircularProgress /> }, () => {
    const { t } = useShopTranslation()
    const shopAPIClient = useShopClient()
    const { data } = useUserStatus(shopAPIClient)

    const notSignedInStr = t('userIdent.signedOut')
    return data?.meta?.is_authenticated ? data.data.user.email : notSignedInStr
  })
)
