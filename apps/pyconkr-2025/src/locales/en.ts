import type { LocaleShape } from '@frontend/common/i18n'

import type { ko } from './ko'

export const en: LocaleShape<typeof ko> = {
  footer: {
    title: 'Weave with Python, Pycon KR 2025',
    committee: 'PyCon Korea 2025 is organized by the PyCon Korea Organizing Committee',
  },
  signInButton: {
    signIn: 'Sign In',
    signOut: 'Sign Out',
  },
}
