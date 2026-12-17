import { randomUUID } from 'node:crypto'

import { baseRow } from '#mock/db/row.ts'
import { db, type Table } from '#mock/db/store.ts'
import type { NotificationHistoryRow, NotificationTemplateRow, SentTo } from '#mock/db/types.ts'
import { escapeHtml, invalid } from '#mock/http.ts'

const VARIABLE_PATTERN = /\{\{\s*([^{}\s|]+)[^{}]*\}\}/g

type Recipient = { recipient: string; context?: Record<string, unknown>; dedupe_key?: string }

/** API 경로의 리소스 이름과 발송 API의 channel 값에 대응하는 테이블 */
export const CHANNELS = {
  email: { resource: 'emailnotification', templates: db.emailTemplates, histories: db.emailHistories },
  nhn_cloud_sms: { resource: 'nhncloudsmsnotification', templates: db.smsTemplates, histories: db.smsHistories },
  nhn_cloud_kakao_alimtalk: { resource: 'nhncloudkakaoalimtalknotification', templates: db.kakaoTemplates, histories: db.kakaoHistories },
} satisfies Record<string, { resource: string; templates: Table<NotificationTemplateRow>; histories: Table<NotificationHistoryRow> }>

export const templateVariables = (data: string): string[] => [...new Set([...data.matchAll(VARIABLE_PATTERN)].map(([, name]) => name))].sort()

const toText = (value: unknown): string => (typeof value === 'string' ? value : value === null || value === undefined ? '' : JSON.stringify(value))

/** `{title, body}` JSON인 템플릿 본문에 변수를 채워 미리보기 HTML을 만든다. */
export const renderTemplate = (data: string, context: Record<string, unknown>): string => {
  const fill = (text: string) =>
    text.replaceAll(VARIABLE_PATTERN, (placeholder, name: string) => (name in context ? toText(context[name]) : placeholder))
  let parsed: { title?: string; body?: string }
  try {
    parsed = JSON.parse(data) as typeof parsed
  } catch {
    parsed = { body: data }
  }
  const body = fill(parsed.body ?? '')
  const isHtml = /<[a-z!][^>]*>/i.test(body)
  return isHtml
    ? body
    : `<h3>${escapeHtml(fill(parsed.title ?? ''))}</h3><pre style="white-space:pre-wrap;font-family:inherit">${escapeHtml(body)}</pre>`
}

/** 실제로 보내지 않는다. 실패 화면을 볼 수 있도록 수신자에 fail이 들어 있으면 실패로 처리한다. */
const deliver = ({ recipient, context = {}, dedupe_key = '' }: Recipient): SentTo => {
  const isFailed = recipient.includes('fail')
  return {
    id: randomUUID(),
    recipient,
    dedupe_key,
    context,
    status: isFailed ? 'FAILED' : 'SENT',
    failure_reason: isFailed ? 'mock 서버가 만든 실패입니다(수신자에 fail 포함).' : null,
  }
}

export const sendNotification = (
  histories: Table<NotificationHistoryRow>,
  content: { template: string | null; template_code: string; template_data: string; sent_from: string },
  recipients: Recipient[],
  userId: number
): NotificationHistoryRow => {
  if (recipients.length === 0) throw invalid('수신자가 없습니다.', 'sent_to_list', 'empty')
  return histories.insert({ ...baseRow(userId), ...content, sent_to_list: recipients.map(deliver) })
}

/** 재시도는 항상 성공시켜 실패 → 성공 흐름을 확인할 수 있게 한다. */
export const retryNotification = (history: NotificationHistoryRow, sentToId?: string) => {
  for (const item of history.sent_to_list) {
    if (item.status === 'FAILED' && (!sentToId || item.id === sentToId)) Object.assign(item, { status: 'SENT', failure_reason: null })
  }
}

export const statusSummary = ({ sent_to_list }: NotificationHistoryRow) => {
  const count = (status: SentTo['status']) => sent_to_list.filter((item) => item.status === status).length
  return { created: count('CREATED'), sending: count('SENDING'), sent: count('SENT'), failed: count('FAILED') }
}
