import { defineLocale } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'participant-portal': typeof ko
  }
}

export const useAppTranslation = defineLocale('participant-portal', { ko, en })
