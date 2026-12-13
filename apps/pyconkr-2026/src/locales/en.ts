import type { LocaleShape } from '@frontend/common/i18n'

import type { ko } from './ko'

export const en: LocaleShape<typeof ko> = {
  footer: {
    title: 'PyCon Korea 2026',
    committee: 'PyCon Korea 2026 is organized by the PyCon Korea Organizing Team',
  },
  userMenu: {
    signIn: 'Sign In',
    myTimetable: 'View My Session Schedule',
    orderHistory: 'Order History',
    manageAccount: 'Manage Account',
    signOut: 'Sign Out',
  },
  store: {
    cart: {
      title: 'Cart',
    },
    orderHistories: {
      title: 'Order History',
      notice:
        'It may take up to 3 minutes for an order to appear after purchase. Please contact the PyCon Korea organizing committee if you encounter any issues.',
      signedInAs: 'Signed in as',
    },
    thankYou: {
      title: 'Thanks for your purchase!',
      goToOrderHistory: 'Go to order history',
      goToHome: 'Go to home',
    },
  },
  myTimetable: {
    title: 'My Schedule',
    signInRequired: 'Sign in required',
    signInToView: 'Sign in to view your session schedule.',
    signIn: 'Sign in',
    addSession: 'Add session',
    kstNotice: 'All times are shown in Korea Standard Time (KST).',
    noSessionsForDay: 'No sessions saved for this day.',
  },
  scheduleToggle: {
    button: {
      add: 'Add',
      remove: 'Remove',
    },
    added: 'Added to your schedule',
    removed: 'Removed from your schedule',
    failed: 'Something went wrong. Please try again.',
    signInRequired: 'Sign in required',
    signInDescription: 'You need to sign in to add sessions to your schedule.',
    cancel: 'Cancel',
    goToSignIn: 'Go to sign in',
  },
}
