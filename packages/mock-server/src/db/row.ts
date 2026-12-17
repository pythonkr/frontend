import { createHash, randomUUID } from 'node:crypto'

import { DateTime } from 'luxon'

import type { Lang } from '#mock/http.ts'

import { db } from './store.ts'
import type { BaseRow } from './types.ts'

/** 백엔드와 같은 KST(+09:00) ISO 문자열 */
export const toKst = (date: DateTime): string => date.setZone('Asia/Seoul').toISO()!
export const now = (): string => toKst(DateTime.now())
export const fromNow = (duration: { days?: number; hours?: number }): string => toKst(DateTime.now().plus(duration))

/** 서버를 다시 켜도 같은 링크가 유지되도록 이름에서 만드는 고정 UUID(v4 형식) */
export const seedId = (name: string): string => {
  const hex = createHash('sha256').update(name).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

export const baseRow = (userId: number | null, id: string = randomUUID()): BaseRow => {
  const at = now()
  return { id, created_at: at, created_by: userId, updated_at: at, updated_by: userId }
}

/** modeltranslation 필드를 언어에 맞게 고른다. 번역이 없으면 한국어로 대체한다. */
export const tr = <K extends string>(row: Record<`${K}_ko` | `${K}_en`, string | null>, field: K, lang: Lang): string =>
  row[`${field}_${lang}`] || row[`${field}_ko`] || ''

export const userLabel = (id: number | null): string | null => {
  const user = db.users.get(id)
  return user ? `[User] ${user.nickname_ko} <${user.email}>` : null
}

/** 백엔드 BaseAbstractSerializer의 공통 필드. 작성자를 id 대신 문자열로 바꾼다. */
export const auditFields = (row: BaseRow) => ({
  created_at: row.created_at,
  created_by: userLabel(row.created_by),
  updated_at: row.updated_at,
  updated_by: userLabel(row.updated_by),
  deleted_at: null,
  deleted_by: null,
})
