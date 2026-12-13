import { useTranslation } from 'react-i18next'

import { registerLocale, useLanguage } from '@frontend/common/i18n'

import { en } from './en'
import { ko } from './ko'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    shop: typeof ko
  }
}

registerLocale('shop', { ko, en })

export const useShopTranslation = () => {
  const language = useLanguage()
  return useTranslation('shop', { lng: language })
}
