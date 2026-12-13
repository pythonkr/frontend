import { useTranslation } from 'react-i18next'

import { registerLocale, useLanguage } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    common: typeof ko
  }
}

registerLocale('common', { ko, en })

export const useCommonTranslation = () => {
  const language = useLanguage()
  return useTranslation('common', { lng: language })
}
