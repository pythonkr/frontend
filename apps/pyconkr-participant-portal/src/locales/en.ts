import type { LocaleShape } from '@frontend/common/i18n'

import type { ko } from './ko'

export const en: LocaleShape<typeof ko> = {
  actions: {
    submit: 'Submit',
    cancel: 'Cancel',
  },
  layout: {
    title: 'PyCon Korea Participant Portal',
    account: 'Account',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    editProfile: 'Edit Profile',
    manageAccount: 'Manage Account',
  },
  loadingPage: {
    message: 'Loading...',
  },
  signIn: {
    title: 'Sign In',
    contact: 'For account-related inquiries,<br/>please contact the\u00a0<mail/>',
    organizingCommittee: 'PyCon Korea Organizing Committee (pyconkr@pycon.kr)',
  },
  home: {
    loginRequired: 'Login is required.',
    greeting: 'Hello, {{nickname}}!',
    myInfo: 'My Information',
    audits: 'Modification Requests',
    sessions: 'Sessions',
    username: 'Username : {{username}}',
    nickname: 'Nickname : {{nickname}}',
    nicknameNotSet: 'Not set',
    email: 'Email : {{email}}',
    editProfile: 'Edit Profile',
    showOnlyOngoingAudits: 'Show only review ongoing modification requests',
    ongoingAuditEmpty: 'No ongoing modification requests.',
    auditEmpty: 'No modification requests.',
    noProfileImage: 'No profile image.',
    registerProfileImage: 'Please register your profile image.',
    auditStatus: {
      requested: 'Under review',
      approved: 'Approved and applied',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
    },
    unknownAuditStatus: 'Unknown status ({{status}})',
  },
  profileEditor: {
    title: 'Edit Profile Information',
    image: 'Profile Image',
    nickname: 'Nickname',
    nicknameDescription: 'The nickname will be used in the speaker biography. Please enter a name that is easy for the audience to remember.',
    accountNotice: 'Login account management such as social login and password change can be done at <link/>.',
    submitSucceeded: 'Profile information update requested. It will be applied after review.',
  },
  sessionEditor: {
    title: 'Edit Session Information',
    sessionGuide: 'Please write the title, summary, and description to spark the interest of the audience in your session.',
    bothLanguagesRecommended:
      '(If you write in only one of the languages, the content will be displayed in that language even if the website is set to a different language. \u00a0We recommend writing in both languages for the benefit of international attendees.)',
    sessionTitle: 'Session Title',
    slideshowUrl: 'Session Slideshow URL',
    slideshowUrlDescription: 'Please enter the URL of the slideshow material to be used during the session. (Optional)',
    summary: 'Session Summary',
    summaryDescription: 'Please enter the short session summary.',
    description: 'Session Description',
    descriptionDescription: 'Please enter the description of the session.\nDetailed descriptions support Markdown syntax.',
    sessionImage: 'Session Image',
    speakerTitle: 'Edit Speaker Information',
    speakerGuide: 'The speaker biography helps the audience understand the speaker.',
    speakerNickname: 'Speaker Nickname',
    speakerNicknameDescription: 'You can change speaker nickname in the profile editor.',
    goToProfileEditor: 'Go to Profile Editor',
    speakerBiography: 'Speaker Biography',
    speakerBiographyDescription: 'Please enter your biography.\nBiographies support Markdown syntax.',
    speakerImage: 'Speaker Image',
    submitSucceeded: 'Presentation information update requested. It will be applied after review.',
  },
  auditPreview: {
    approved: 'This is a modification request that has been approved and applied.',
    requested: 'The PyCon Korea Organizing Committee is currently reviewing your modification request.',
    rejected: 'Your modification request has been rejected. ',
    rejectReason: 'The reason for rejection is as follows: ',
    cancelled: 'This is a modification request that you have cancelled.',
    unknown: 'Unknown status.',
  },
  auditInProgress: {
    notice:
      'A modification request is currently in progress.<br/>You cannot change the information until the modification request is completed.<br/>If you have changes to make, please cancel the modification request and submit a new one.',
    cancelRequest: 'Cancel Request',
  },
  auditCancelDialog: {
    title: 'Confirm Withdrawal of Modification Request',
    content:
      'Are you sure you want to withdraw your modification request?<br/>After withdrawal, you will need to submit a new modification request.<br/>To continue, please click the <chip/> button below.',
    withdraw: 'Withdraw Request',
    succeeded: 'Modification request has been canceled.',
  },
  submitConfirm: {
    title: 'Confirm Submission',
    content:
      'Once you submit, the PyCon Korea organizing committee will review your submission and notify you of the results.<br/>Please double-check your content as you will need to withdraw and resubmit if you wish to make changes after submission.<br/>To continue, please click the <chip/> button below.',
  },
  fileUpload: {
    title: 'Upload File',
    upload: 'Upload',
    fileNotSelected: 'No file selected.',
    uploadFailed: 'Failed to upload file.',
    completedTitle: 'File Upload Completed',
    setAsValueConfirm: 'Do you want to set the uploaded file as the current value?',
    yes: 'Yes',
    no: 'No',
  },
  fileSelector: {
    noImage: 'No image available.',
    notSelected: 'Not selected',
    upload: 'Upload File',
  },
  multiLanguageField: {
    korean: 'Korean',
    english: 'English',
  },
}
