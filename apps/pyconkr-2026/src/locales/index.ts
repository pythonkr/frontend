import { useTranslation } from 'react-i18next'

import { registerLocale, useLanguage } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'pyconkr-2026': typeof ko
  }
}

registerLocale('pyconkr-2026', { ko, en })

export const useAppTranslation = () => {
  const language = useLanguage()
  return useTranslation('pyconkr-2026', { lng: language })
}
