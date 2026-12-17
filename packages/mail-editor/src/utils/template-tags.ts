import { decodeEntities } from '@frontend/mail-editor/utils/entities'

export const TEMPLATE_TAG_PATTERN = /\{\{(?:(?!\{\{|\}\})[\s\S])*\}\}|\{%(?:(?!%\})[\s\S])*%\}/g

const HTML_TAG_START = /<[a-z/!?]/i

// 백엔드(Django)는 엔티티로 바뀌었거나 줄이 바뀐 태그를 해석하지 못하므로, 태그 안을 한 줄짜리 원문으로 되돌린다.
// HTML이 섞여 있으면 정제를 우회할 수 있어 되돌리지 않는다.
export const templateTagSource = (tag: string): string | undefined => {
  const source = decodeEntities(tag).replace(/\s*\n\s*/g, ' ')
  return HTML_TAG_START.test(source) ? undefined : source
}

export const restoreTemplateTags = (html: string): string => html.replace(TEMPLATE_TAG_PATTERN, (tag) => templateTagSource(tag) ?? tag)
