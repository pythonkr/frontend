import type { MouseEvent } from 'react'

export const stopAnd = (fn: () => void) => (e: MouseEvent) => {
  e.stopPropagation()
  fn()
}

// Clicking rendered email content selects or edits it; a link inside must not navigate the editor page.
export const preventLinkNavigation = (e: MouseEvent) => {
  if (e.target instanceof Element && e.target.closest('a')) e.preventDefault()
}
