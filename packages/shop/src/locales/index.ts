import { defineLocale } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    shop: typeof ko
  }
}

export const useShopTranslation = defineLocale('shop', { ko, en })
