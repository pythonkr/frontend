import DOMPurify from 'dompurify'

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => ESCAPES[c])

export const decodeEntities = (text: string): string =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
    if (body[0] !== '#') return NAMED_ENTITIES[body.toLowerCase()] ?? entity
    const code = body[1] === 'x' || body[1] === 'X' ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10)
    return code <= 0x10ffff ? String.fromCodePoint(code) : entity
  })

// Keeps the inline formatting the editor produces (marks, inline styles, links with target/rel) and drops
// script vectors. DOMPurify needs a DOM; without one rendering fails loudly instead of emitting unsanitized
// or mangled HTML.
export const sanitizeHtml = (html: string): string => {
  if (!DOMPurify.isSupported) throw new Error('sanitizeHtml needs a DOM: render in a browser or a DOM environment such as jsdom')
  return DOMPurify.sanitize(html, { ADD_ATTR: ['target'] })
}
