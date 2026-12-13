import { defineLocale } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    common: typeof ko
  }
}

export const useCommonTranslation = defineLocale('common', { ko, en })
