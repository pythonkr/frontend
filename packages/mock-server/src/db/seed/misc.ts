import { seedId } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import { closeAudit, requestPresentationChange, requestUserChange, speakersOf } from '#mock/domain/audit.ts'
import { CHANNELS, sendNotification } from '#mock/domain/notification.ts'

import { ADMIN_ID, daysAgo, EVENT_2026, seedRow } from './helpers.ts'
import { SPEAKER_IDS } from './users.ts'

const TEMPLATES = [
  {
    channel: 'email',
    code: 'payment-completed',
    title: '결제 완료 안내',
    sent_from: 'noreply@example.com',
    data: {
      title: '{{ order_name }} 결제가 완료되었습니다',
      body: '<h2>{{ customer_name }}님, 감사합니다.</h2><p>주문: {{ order_name }}</p><p>금액: {{ first_paid_price }}원</p>',
    },
  },
  {
    channel: 'email',
    code: 'ticket-guide',
    title: '입장 안내',
    sent_from: 'noreply@example.com',
    data: { title: '입장 안내', body: '<p>{{ participant_name }}님, 아래 QR로 입장해주세요.</p><p><a href="{{ scancode_url }}">QR 보기</a></p>' },
  },
  {
    channel: 'nhn_cloud_sms',
    code: 'sms-guide',
    title: '문자 안내',
    sent_from: '02-000-0000',
    data: { body: '[파이콘 한국] {{ customer_name }}님, 행사장에서 만나요!' },
  },
  {
    channel: 'nhn_cloud_kakao_alimtalk',
    code: 'kakao-guide',
    title: '알림톡 안내',
    sent_from: 'mock-sender-key',
    data: { body: '{{ customer_name }}님, {{ order_name }} 주문이 확인되었습니다.' },
  },
] as const

const seedNotifications = () => {
  for (const { channel, code, title, sent_from, data } of TEMPLATES) {
    const { templates, histories } = CHANNELS[channel]
    const template = templates.insert({
      ...seedRow(`template:${code}`),
      code,
      title,
      description: `${title} mock 템플릿`,
      data: JSON.stringify(data),
      editor_source: null,
      sent_from,
    })
    const context = {
      customer_name: '이참가',
      participant_name: '이참가',
      order_name: '일반 티켓',
      first_paid_price: 55000,
      scancode_url: 'example.com/qr',
    }
    const recipients = channel === 'email' ? ['user2@example.com', 'fail@example.com'] : ['010-0000-0002', '010-0000-fail']
    sendNotification(
      histories,
      { template: template.id, template_code: code, template_data: template.data, sent_from },
      recipients.map((recipient) => ({ recipient, context })),
      ADMIN_ID
    )
  }
}

const seedAudits = () => {
  const presentationOf = (userId: number) => db.presentations.all().find(({ id }) => speakersOf(id).some(({ user }) => user === userId))!
  const requestTalkChange = (userId: number, title_ko: string) => {
    const presentation = presentationOf(userId)
    const speakers = speakersOf(presentation.id).map(({ id }) => ({
      id,
      biography_ko: '소개를 새로 썼습니다.',
      biography_en: 'An updated biography.',
      image: userId === SPEAKER_IDS[2] ? seedId('file:speaker-new-photo') : null,
    }))
    return requestPresentationChange(db.users.get(userId)!, presentation, { title_ko, speakers })
  }

  requestTalkChange(SPEAKER_IDS[2], '천만 행을 노트북에서 다루기 (개정판)')
  requestUserChange(db.users.get(SPEAKER_IDS[3])!, { nickname_ko: '조딕셔너리', nickname_en: 'Dictionary Cho' })
  closeAudit(requestTalkChange(SPEAKER_IDS[4], '제너레이터, 어디까지 써 봤나요'), ADMIN_ID, 'rejected', '제목은 처음 제출한 내용을 유지해주세요.')
  closeAudit(requestUserChange(db.users.get(SPEAKER_IDS[5])!, { nickname_ko: '장이터', nickname_en: 'Iterator J.' }), ADMIN_ID, 'approved')
}

export const seedMisc = () => {
  seedNotifications()
  seedAudits()
  db.googleOAuth2.insert({ ...seedRow('google-oauth2:1'), refresh_token: 'mock-refresh-token' })
  db.registrationDeskConfigs.insert({
    ...seedRow('registration-desk:1'),
    name: '2026 등록 데스크',
    event: EVENT_2026,
    start_date: '2026-08-15',
    end_date: '2026-08-17',
    categories: [seedId('shop-category:ticket')],
  })
  db.bookmarks.insert({ id: `2:${seedId('presentation:2026:2')}`, user: 2, presentation: seedId('presentation:2026:2') })
  db.userMerges.insert({ ...seedRow('merge:1', daysAgo(5)), source: 14, target: 15, reverted_at: daysAgo(4), merged_objects: [] })
}
