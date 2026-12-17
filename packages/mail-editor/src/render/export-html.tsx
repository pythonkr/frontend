import { render } from '@react-email/render'

import { EmailDocumentRenderer } from '@frontend/mail-editor/render/email-renderer'
import type { EmailDocument } from '@frontend/mail-editor/types/schema'
import { restoreTemplateTags } from '@frontend/mail-editor/utils/template-tags'

export const exportHTML = async (doc: EmailDocument): Promise<string> => {
  const exportDoc: EmailDocument = { ...doc, sampleValues: {} }
  // pretty는 긴 줄을 접으면서 템플릿 태그 안에서도 줄을 바꾼다.
  return restoreTemplateTags(await render(<EmailDocumentRenderer doc={exportDoc} />, { pretty: true }))
}

export type PreviewTheme = 'light' | 'dark-invert' | 'dark-bg'

const OVERSCROLL_RULE = 'html,body{overscroll-behavior:contain}'

const THEME_RULES: Record<PreviewTheme, string> = {
  light: '',
  'dark-invert': 'html{background:#e3e3e1;filter:invert(1) hue-rotate(180deg)}img,picture,video,svg{filter:invert(1) hue-rotate(180deg)}',
  'dark-bg': 'html{background:#1c1c1e}body{background:#1c1c1e!important}',
}

export const renderPreviewHTML = async (doc: EmailDocument): Promise<string> => render(<EmailDocumentRenderer doc={doc} />, { pretty: false })

export const injectPreviewStyle = (html: string, theme: PreviewTheme): string => {
  const style = `<style>${OVERSCROLL_RULE}${THEME_RULES[theme]}</style>`
  return html.includes('</head>') ? html.replace('</head>', `${style}</head>`) : `${style}${html}`
}
