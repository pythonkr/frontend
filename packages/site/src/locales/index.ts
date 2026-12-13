import { useTranslation } from 'react-i18next'

import { registerLocale, useLanguage } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    site: typeof ko
  }
}

registerLocale('site', { ko, en })

export const useSiteTranslation = () => {
  const language = useLanguage()
  return useTranslation('site', { lng: language })
}
