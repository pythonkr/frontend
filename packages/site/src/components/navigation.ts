import { useEffect, useState } from 'react'
import { isEmpty, isNonNullish } from 'remeda'

import type { NestedSiteMapSchema } from '@frontend/common/schemas/backendAPI'
import { useAppContext } from '@frontend/site/contexts/app-context'

export const visibleChildren = (menu: NestedSiteMapSchema) => menu.children.filter((c) => !c.hide)

export const hasVisibleChildren = (menu: NestedSiteMapSchema) => menu.children.some((c) => !c.hide)

/** 현재 경로의 사이트맵 깊이에서 제목 배너에 보일 상위 경로들. route는 앞선 항목의 route_code를 이은 상대 경로. */
export const getBreadCrumbs = (currentSiteMapDepth: (NestedSiteMapSchema | undefined)[]) => {
  const parents = isEmpty(currentSiteMapDepth.slice(1, -1)) ? currentSiteMapDepth.slice(0, -1) : currentSiteMapDepth.slice(1, -1)
  return parents.filter(isNonNullish).map(({ name }, index, crumbs) => ({
    name,
    route: crumbs
      .slice(0, index + 1)
      .map((crumb) => `${crumb.route_code}/`)
      .join(''),
  }))
}

type DesktopNavigationState = {
  depth1?: NestedSiteMapSchema
  depth2?: NestedSiteMapSchema
  depth3?: NestedSiteMapSchema
}

/** 데스크톱 헤더의 마우스 오버 메뉴(1~3단계) 상태. 언어가 바뀌면 닫힌다. */
export const useDesktopNavigation = () => {
  const { language } = useAppContext()
  const [navState, setNavState] = useState<DesktopNavigationState>({})

  const resetDepths = () => setNavState({})
  const setDepth1 = (depth1?: NestedSiteMapSchema) => setNavState({ depth1 })
  const setDepth2 = (depth2?: NestedSiteMapSchema) => setNavState((ps) => ({ ...ps, depth2, depth3: undefined }))
  const setDepth3 = (depth3?: NestedSiteMapSchema) => setNavState((ps) => ({ ...ps, depth3 }))

  const getDepth2Route = (nextRoute?: string) => (navState.depth1?.route_code || '') + `/${nextRoute || ''}`
  const getDepth3Route = (nextRoute?: string) => getDepth2Route(navState.depth2?.route_code) + `/${nextRoute || ''}`

  useEffect(resetDepths, [language])

  return { navState, resetDepths, setDepth1, setDepth2, setDepth3, getDepth2Route, getDepth3Route }
}

type MobileNavigationLevel = 'depth1' | 'depth2' | 'depth3'

type MobileNavigationState = {
  level: MobileNavigationLevel
  depth1?: NestedSiteMapSchema
  depth2?: NestedSiteMapSchema
}

const INITIAL_MOBILE_NAVIGATION: MobileNavigationState = { level: 'depth1' }

/** 모바일 메뉴 drawer의 단계 이동 상태. handleClose는 drawer를 닫으며 처음 단계로 되돌린다. */
export const useMobileNavigation = (onClose: () => void) => {
  const [navState, setNavState] = useState<MobileNavigationState>(INITIAL_MOBILE_NAVIGATION)

  const resetNavigation = () => setNavState(INITIAL_MOBILE_NAVIGATION)

  const navigateToDepth2 = (depth1: NestedSiteMapSchema) => {
    setNavState({ level: 'depth2', depth1 })
  }

  const navigateToDepth3 = (depth2: NestedSiteMapSchema) => {
    setNavState((prev) => ({ ...prev, level: 'depth3', depth2 }))
  }

  const goBack = () => {
    if (navState.level === 'depth3') {
      setNavState((prev) => ({ ...prev, level: 'depth2', depth2: undefined }))
    } else if (navState.level === 'depth2') {
      resetNavigation()
    }
  }

  const handleClose = () => {
    onClose()
    resetNavigation()
  }

  return { navState, navigateToDepth2, navigateToDepth3, goBack, handleClose }
}
