import { type Dispatch, type SetStateAction, createContext, useContext, useEffect } from 'react'

import type { NestedSiteMapSchema, SponsorTierSchema } from '@frontend/common/schemas/backendAPI'
import { storeLanguage } from '@frontend/common/utils'
type LanguageType = 'ko' | 'en'

export type AppContextType = {
  language: LanguageType
  shouldShowTitleBanner: boolean
  shouldShowSponsorBanner: boolean

  siteMapNode?: NestedSiteMapSchema
  sponsorTiers?: SponsorTierSchema[]
  title: string
  currentSiteMapDepth: (NestedSiteMapSchema | undefined)[]

  setAppContext: Dispatch<SetStateAction<Omit<AppContextType, 'setAppContext'>>>
}

export const AppContext = createContext<AppContextType | undefined>(undefined)

export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useAppContext must be used within an AppContextProvider')
  }
  return context
}

/** 페이지 제목과 상단 제목·하단 후원사 배너 표시 여부를 AppContext에 반영한다. */
export const usePageMeta = (title: string, { titleBanner, sponsorBanner }: { titleBanner: boolean; sponsorBanner: boolean }) => {
  const { setAppContext } = useAppContext()
  useEffect(() => {
    setAppContext((prev) => ({ ...prev, title, shouldShowTitleBanner: titleBanner, shouldShowSponsorBanner: sponsorBanner }))
  }, [setAppContext, title, titleBanner, sponsorBanner])
}

/** 표시 언어를 바꾸고 다음 방문을 위해 저장한다. */
export const useSetLanguage = () => {
  const { setAppContext } = useAppContext()
  return (language: LanguageType) => {
    storeLanguage(language)
    setAppContext((ps) => (ps.language === language ? ps : { ...ps, language }))
  }
}
