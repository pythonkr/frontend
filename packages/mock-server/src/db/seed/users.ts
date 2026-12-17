import { seedId } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'

import { ADMIN_ID, daysAgo, seedImage, seedRow } from './helpers.ts'

export const BUYER_ID = 2
const NEWCOMER_ID = 3

/** 로그인 버튼마다 정해 둔 사용자 */
const PERSONAS: { id: number; provider: string; description: string }[] = [
  { id: ADMIN_ID, provider: 'google', description: '관리자 겸 발표자' },
  { id: BUYER_ID, provider: 'naver', description: '구매 내역이 있는 참가자' },
  { id: NEWCOMER_ID, provider: 'kakao', description: '구매 내역이 없는 새 참가자' },
]

// cspell:ignore Unyoung Chamga Singyu Choi Gener Kang Yoon Jang Numpa
const NAMES: [ko: string, en: string][] = [
  ['김운영', 'Unyoung Kim'],
  ['이참가', 'Chamga Lee'],
  ['박신규', 'Singyu Park'],
  ['최데코', 'Deco Choi'],
  ['정제너', 'Gener Jung'],
  ['강튜플', 'Tuple Kang'],
  ['조딕트', 'Dict Cho'],
  ['윤람다', 'Lambda Yoon'],
  ['장이터', 'Iter Jang'],
  ['임어싱', 'Async Lim'],
  ['한타입', 'Typing Han'],
  ['오판다', 'Panda Oh'],
  ['서넘파', 'Numpa Seo'],
  ['신휠즈', 'Wheels Shin'],
  ['권파이', 'Pi Kwon'],
]

export const SPEAKER_IDS = [4, 5, 6, 7, 8, 9, 10, 11]
export const ATTENDEE_IDS = [9, 10, 11, 12, 13, 14, 15]

export const contactOf = (id: number) => ({
  name: db.users.get(id)!.nickname_ko ?? '',
  phone: `010-0000-${String(id).padStart(4, '0')}`,
  email: db.users.get(id)!.email,
})

export const seedUsers = () => {
  for (const [index, [nickname_ko, nickname_en]] of NAMES.entries()) {
    const id = index + 1
    const email = `user${id}@example.com`
    const username = nickname_en.toLowerCase().replace(' ', '.')
    db.users.insert({
      id,
      unique_id: seedId(`user:${id}`),
      username,
      email,
      nickname_ko,
      nickname_en,
      image: null,
      is_active: true,
      is_superuser: id === ADMIN_ID,
      date_joined: daysAgo(200 - id),
      last_login: daysAgo(id),
      dooray_api_key: null,
    })
    db.emailAddresses.insert({ id, user: id, email, verified: true, primary: true })
    const persona = PERSONAS.find((item) => item.id === id)
    db.socialAccounts.insert({
      id,
      user: id,
      provider: persona?.provider ?? 'google',
      uid: `mock-uid-${id}`,
      last_login: daysAgo(id),
      date_joined: daysAgo(200 - id),
      extra_data: persona ? { persona: persona.description } : {},
    })
  }
  for (const id of SPEAKER_IDS) {
    const { nickname_en } = db.users.get(id)!
    db.users.get(id)!.image = seedImage({ name: `profile-${id}`, label: nickname_en!.split(' ')[0], background: '#646FFF', width: 320, owner: id })
  }

  for (const [index, provider] of ['google', 'naver', 'kakao'].entries()) {
    const common = { provider_id: '', client_id: `mock-${provider}-client`, secret: 'mock-secret', key: '', settings: {} }
    db.socialApps.insert({ id: index + 1, provider, name: provider, ...common })
  }
  db.organizations.insert({ ...seedRow('organization:pyconkr'), name_ko: '파이콘 한국 준비위원회', name_en: 'PyCon Korea Organizing Team' })
  db.mcpTokens.insert({ ...seedRow('mcp-token:1'), user: ADMIN_ID, last_used_at: daysAgo(1) })
}
