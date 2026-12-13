const MAILTO_HREF = `mailto:pyconkr@pycon.kr?subject=${encodeURIComponent('파이콘 한국 문의')}&body=`

export const useEmail: () => { mailtoHref: string; sendEmail: () => void } = () => ({
  mailtoHref: MAILTO_HREF,
  sendEmail: () => {
    window.location.href = MAILTO_HREF
  },
})
