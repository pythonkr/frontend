import i18next, { type i18n, type ResourceNamespaceMap } from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'

import type { ContextOptions } from '@frontend/common/contexts'

type Language = ContextOptions['language']

/** ko 리소스와 같은 키 구조를 강제한다(값은 아무 문자열). en에서 번역이 빠지면 타입 오류가 난다. */
export type LocaleShape<T> = { readonly [K in keyof T]: T[K] extends string ? string : LocaleShape<T[K]> }

// 리소스를 번들에 포함하므로 동기 초기화한다. 전역 언어는 바꾸지 않고, 언어별 클론을 CommonContextProvider가 공급한다.
void i18next.use(initReactI18next).init({
  lng: 'ko',
  fallbackLng: 'ko',
  resources: {},
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
})

const instances = new Map<Language, i18n>()

/** 표시 언어로 고정한 i18next 인스턴스. 리소스 저장소는 원본과 공유한다. */
export const getI18nInstance = (language: Language): i18n => {
  let instance = instances.get(language)
  if (!instance) {
    instance = i18next.cloneInstance({ lng: language })
    instances.set(language, instance)
  }
  return instance
}

/** 백엔드 enum 같은 런타임 값이 리소스 묶음의 키인지 확인한다. 모르는 값이면 키 경로가 보이지 않게 대체 문구를 쓴다. */
export const isKeyOf = <T extends object>(resource: T, key: string): key is Extract<keyof T, string> => Object.hasOwn(resource, key)

/** 패키지 네임스페이스의 ko·en 리소스를 등록하고, 그 네임스페이스의 번역 훅을 돌려준다. */
export const defineLocale = <const NS extends keyof ResourceNamespaceMap>(
  ns: NS,
  { ko, en }: { ko: ResourceNamespaceMap[NS]; en: LocaleShape<ResourceNamespaceMap[NS]> }
) => {
  i18next.addResourceBundle('ko', ns, ko)
  i18next.addResourceBundle('en', ns, en)
  return function useNamespaceTranslation() {
    return useTranslation(ns)
  }
}
