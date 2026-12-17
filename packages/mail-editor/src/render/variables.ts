import { escapeHtml } from '@frontend/mail-editor/utils/html'

export const VAR_PATTERN = /\{\{\s*(\w+)\s*\}\}/g

const substitute = (text: string, sampleValues: Record<string, string>, encode: (value: string) => string): string => {
  if (!text.includes('{{')) return text
  return text.replace(VAR_PATTERN, (match, name: string) => (Object.hasOwn(sampleValues, name) ? encode(sampleValues[name]) : match))
}

// For plain-text values (attributes set through React props, the inbox preview); React escapes the result.
export const substituteVariables = (text: string, sampleValues: Record<string, string>): string => substitute(text, sampleValues, (value) => value)

// For HTML, sample values are escaped the way an auto-escaping template engine would, so they render as text.
export const substituteVariablesInHtml = (html: string, sampleValues: Record<string, string>): string => substitute(html, sampleValues, escapeHtml)
