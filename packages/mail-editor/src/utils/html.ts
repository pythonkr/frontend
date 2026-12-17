import DOMPurify from 'dompurify'

import { escapeHtml } from '@frontend/mail-editor/utils/entities'
import { TEMPLATE_TAG_PATTERN, templateTagSource } from '@frontend/mail-editor/utils/template-tags'

// 블록은 iframe이 아니라 admin 화면에 바로 그려지므로, 화면 전체에 영향을 주거나 입력을 받는 태그는 뺀다.
const FORBID_TAGS = ['style', 'form', 'input', 'button', 'textarea', 'select']

// Keeps the inline formatting the editor produces (marks, inline styles, links with target/rel) and drops
// script vectors. DOMPurify needs a DOM; without one rendering fails loudly instead of emitting unsanitized
// or mangled HTML.
export const sanitizeHtml = (html: string): string => {
  if (!DOMPurify.isSupported) throw new Error('sanitizeHtml needs a DOM: render in a browser or a DOM environment such as jsdom')
  // 템플릿 태그 안의 따옴표나 부등호가 HTML로 해석되지 않도록, 정제하는 동안 자리표시자로 바꿔 둔다.
  const sources: string[] = []
  const masked = html.replace(TEMPLATE_TAG_PATTERN, (tag) => {
    const source = templateTagSource(tag)
    return source === undefined ? tag : `\uE000${sources.push(source) - 1}\uE001`
  })
  return DOMPurify.sanitize(masked, { ADD_ATTR: ['target'], FORBID_TAGS }).replace(/\uE000(\d+)\uE001/g, (_, i: string) =>
    escapeHtml(sources[Number(i)] ?? '')
  )
}
