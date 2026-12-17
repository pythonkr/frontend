import { EmailDocumentSchema, type EmailDocument } from '@frontend/mail-editor/types/schema'
import { newId } from '@frontend/mail-editor/utils/ids'

// 스토어는 id로 대상을 찾으므로, 손으로 복제한 JSON에 겹치는 id가 있으면 새로 발급한다.
const reissueDuplicateIds = (doc: EmailDocument): EmailDocument => {
  const seen = new Set<string>()
  const claim = (node: { id: string }, prefix: string) => {
    if (seen.has(node.id)) node.id = newId(prefix)
    seen.add(node.id)
  }
  for (const row of doc.rows) {
    claim(row, 'r')
    for (const col of row.columns) {
      claim(col, 'c')
      for (const block of col.blocks) claim(block, 'b')
    }
  }
  return doc
}

export const parseEmailDocument = (json: string): EmailDocument => {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch (err) {
    throw new Error(`JSON 파싱 실패: ${err instanceof Error ? err.message : String(err)}`, { cause: err })
  }
  const result = EmailDocumentSchema.safeParse(parsed)
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 5)
      .map((i) => {
        const path = i.path.length > 0 ? i.path.join('.') : '(root)'
        return `  • ${path}: ${i.message}`
      })
      .join('\n')
    const more = result.error.issues.length > 5 ? `\n  ...외 ${result.error.issues.length - 5}개` : ''
    throw new Error(`유효한 EmailDocument 형식이 아닙니다:\n${issues}${more}`)
  }
  return reissueDuplicateIds(result.data)
}

export const stringifyEmailDocument = (doc: EmailDocument): string => JSON.stringify(doc, null, 2)
