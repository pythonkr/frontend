import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'

import { useCommonContext } from '@frontend/common/hooks/useCommonContext'

/** ko 리소스와 같은 키 구조를 강제한다(값은 아무 문자열). en에서 번역이 빠지면 타입 오류가 난다. */
export type LocaleShape<T> = { readonly [K in keyof T]: T[K] extends string ? string : LocaleShape<T[K]> }

// 리소스를 번들에 포함하므로 동기 초기화한다. 표시 언어는 i18next 전역 상태가 아니라 CommonContext의 language를 따른다.
void i18next.use(initReactI18next).init({
  lng: 'ko',
  fallbackLng: 'ko',
  resources: {},
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
})

/** 패키지 네임스페이스의 ko·en 리소스를 등록한다. */
export const registerLocale = <T extends object>(ns: string, { ko, en }: { ko: T; en: LocaleShape<T> }) => {
  i18next.addResourceBundle('ko', ns, ko)
  i18next.addResourceBundle('en', ns, en)
}

/** 번역 훅에 넘길 현재 표시 언어. */
export const useLanguage = () => useCommonContext().language
