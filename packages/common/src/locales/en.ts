import type { LocaleShape } from '@frontend/common/i18n'

import type { ko } from './ko'

export const en: LocaleShape<typeof ko> = {
  fileInput: {
    selectFile: 'Select File',
    resetSelection: 'Reset File Selection',
    guide:
      'Click the <selectButton/> button below to select a photo, or drag and drop a file directly into this box to upload it, or paste a photo using <kbd>Ctrl</kbd>+<kbd>V</kbd>!',
    imageOnly: 'Only image files can be uploaded.',
    notModifiable: 'You cannot modify the file after uploading.',
    publicUrl: 'The file will be provided as a publicly accessible URL.',
    currentFile: 'Currently selected file: {{name}}',
    noFile: 'None',
    fileNotSelected: 'No file selected.',
    fileNotInClipboard: 'No file in clipboard.',
    acceptedFileNotInClipboard: 'No image file in clipboard.',
    fileIsEmpty: 'File not found or file is empty.',
    fileNotAccepted: 'Only image file can be uploaded.',
    fileReadError: 'An error occurred while reading the file.',
    fileSelected: 'File {{name}} selected successfully',
  },
  signIn: {
    alreadySignedIn: 'You are already signed in as {{username}}!',
    google: 'Sign In with Google',
    naver: 'Sign In with Naver',
    kakao: 'Sign In with Kakao',
    failed: 'Social login failed: {{error}}',
    syncSessionCookie: '[localhost] Sync session cookie (click before sign in)',
    emailNotice: 'For email login, please visit <link/>.',
  },
  session: {
    listMayChange: "* The list of sessions may change due to the speaker's circumstances.",
  },
  timetable: {
    breakTime: 'Break Time ({{duration}}min.)',
    scrollable: 'Scroll horizontally to see more',
    kstNotice: 'All times are shown in Korea Standard Time (KST).',
    scrollLeft: 'Scroll left',
    scrollRight: 'Scroll right',
    noSessions: 'No sessions to display.',
  },
  map: {
    services: { kakao: 'Kakaomap', naver: 'NAVER Map', google: 'Google Maps' },
    loadFailed: "Couldn't load Kakao Map. Please use the button below.",
    openIn: 'Open in {{name}}',
  },
}
