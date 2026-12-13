import type { LocaleShape } from '@frontend/common/i18n'

import type { ko } from './ko'

export const en: LocaleShape<typeof ko> = {
  footer: {
    links: {
      codeOfConduct: 'PyCon Korea Code of Conduct',
      termsOfService: 'Terms of Service',
      privacyPolicy: 'Privacy Policy',
    },
    organization: 'Python Korea',
    address: '24-4, Gangnam-daero 84-gil, Gangnam-gu, Seoul, Republic of Korea',
    representative: 'Representative : Kwon-Han Bae',
    phone: 'Phone Number : 031-261-2203, 010-5298-6622, 010-8259-3013 (SMS)',
    businessRegistrationNumber: 'Business Registration Number : 338-82-00046',
    checkBusinessRegistration: 'Check Business Registration Information',
    mailOrderSalesNumber: 'Mail Order Sales Registration Number : 2023-SEOUL-GANGNAM-03501',
    hostingProvider: 'Hosting Provider : SMILESERV Co., Ltd. (iwinv)',
    contact: 'Contact: ',
    copyright: '© {{year}}, Python Korea, All rights reserved.',
    builtWithDjango: 'Built with the Django web framework for Python',
  },
  sponsorBanner: {
    title: 'Sponsor List',
  },
  presentation: {
    pageTitle: 'Presentation Detail',
    descriptionFallback: 'Description of the presentation is under preparation!',
    categories: 'Categories',
    speakers: 'Speakers',
    slideShow: 'Presentation Slideshow',
    slideShowLink: 'Link',
    datetime: 'Presentation Time (KST)',
    schedule: '{{start}}  -  {{end}} ({{duration}}min.)',
    imageLoadFailed: 'Unable to load the presentation image at the moment.<br/>Please try again later.',
  },
  sponsor: {
    title: 'Sponsor',
    descriptionFallback: "This sponsor's description is under preparation!",
  },
  signIn: {
    title: 'Sign In',
  },
}
