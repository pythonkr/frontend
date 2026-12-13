import { defineLocale } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    site: typeof ko
  }
}

export const useSiteTranslation = defineLocale('site', { ko, en })
