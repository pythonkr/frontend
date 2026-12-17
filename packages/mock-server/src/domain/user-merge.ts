import { randomUUID } from 'node:crypto'

import { baseRow, now } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { MergedObject, UserMergeHistoryRow } from '#mock/db/types.ts'
import { invalid } from '#mock/http.ts'

/** 계정을 합칠 때 소유자를 옮기는 데이터 */
const OWNED = [
  { app: 'shop', resource: 'order', rows: () => db.orders.all() },
  { app: 'allauth', resource: 'emailaddress', rows: () => db.emailAddresses.all() },
  { app: 'allauth', resource: 'socialaccount', rows: () => db.socialAccounts.all() },
  { app: 'user', resource: 'mcptoken', rows: () => db.mcpTokens.all() },
  { app: 'event', resource: 'presentationspeaker', rows: () => db.speakers.all() },
]

/** 검증하고 이력 행을 만든다. 아직 아무것도 옮기지 않으므로 미리보기에도 쓴다. */
export const planMerge = ({ source, target }: { source?: number; target?: number }, userId: number): UserMergeHistoryRow => {
  const [from, to] = [db.users.get(source), db.users.get(target)]
  if (!from) throw invalid('유효하지 않은 사용자입니다.', 'source', 'does_not_exist')
  if (!to) throw invalid('유효하지 않은 사용자입니다.', 'target', 'does_not_exist')
  if (from === to) throw invalid('같은 계정끼리는 병합할 수 없습니다.', 'target')
  const emailsOf = (id: number) => db.emailAddresses.all().filter(({ user }) => user === id)
  if (emailsOf(to.id).length === 0) throw invalid('대상 계정에 인증된 이메일이 없습니다.', 'detail')
  if ([...emailsOf(from.id), ...emailsOf(to.id)].some(({ verified }) => !verified))
    throw invalid('인증되지 않은 이메일이 있어 병합할 수 없습니다.', 'detail')

  const merged_objects: MergedObject[] = OWNED.flatMap(({ app, resource, rows }) =>
    rows()
      .filter(({ user }) => user === from.id)
      .map(({ id }) => ({ id: randomUUID(), target_type_app: app, target_type_resource: resource, target_id: String(id), field_names: ['user'] }))
  )
  return { ...baseRow(userId), source: from.id, target: to.id, reverted_at: null, merged_objects }
}

const moveObjects = (history: UserMergeHistoryRow, userId: number) => {
  for (const { target_type_app, target_type_resource, target_id } of history.merged_objects) {
    const owned = OWNED.find(({ app, resource }) => app === target_type_app && resource === target_type_resource)
    const row = owned?.rows().find(({ id }) => String(id) === target_id)
    if (row) row.user = userId
  }
}

export const applyMerge = (history: UserMergeHistoryRow): UserMergeHistoryRow => {
  moveObjects(history, history.target)
  db.users.get(history.source)!.is_active = false
  return db.userMerges.insert(history)
}

export const revertMerge = (history: UserMergeHistoryRow) => {
  if (history.reverted_at) throw invalid('이미 되돌린 병합입니다.', 'detail')
  moveObjects(history, history.source)
  db.users.get(history.source)!.is_active = true
  history.reverted_at = now()
}
