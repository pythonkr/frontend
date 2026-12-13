import { useTranslation } from 'react-i18next'

import { registerLocale, useLanguage } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'participant-portal': typeof ko
  }
}

registerLocale('participant-portal', { ko, en })

export const useAppTranslation = () => {
  const language = useLanguage()
  return useTranslation('participant-portal', { lng: language })
}
