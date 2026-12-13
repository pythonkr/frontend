import type { FC, ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'

import { context, type ContextOptions } from '@frontend/common/contexts'
import { getI18nInstance } from '@frontend/common/i18n'

type CommonContextProps = {
  options: ContextOptions
  children: ReactNode
}

/** 공용 설정과 함께, 표시 언어(options.language)로 고정한 i18next 인스턴스를 하위 트리에 공급한다. */
export const CommonContextProvider: FC<CommonContextProps> = ({ options, children }) => (
  <context.Provider value={options}>
    <I18nextProvider i18n={getI18nInstance(options.language)}>{children}</I18nextProvider>
  </context.Provider>
)
