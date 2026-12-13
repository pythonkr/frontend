import { defineLocale } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'pyconkr-2026': typeof ko
  }
}

export const useAppTranslation = defineLocale('pyconkr-2026', { ko, en })
