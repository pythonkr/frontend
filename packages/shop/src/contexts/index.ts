import { createContext } from 'react'

export type ContextOptions = {
  shopImpAccountId: string
}

export const context = createContext<ContextOptions>({
  shopImpAccountId: '',
})
