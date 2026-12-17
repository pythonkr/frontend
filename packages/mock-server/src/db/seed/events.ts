import { seedId } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'

import { ADMIN_ID, dateDaysAgo, EVENT_2025, EVENT_2026, seedImage, seedRow } from './helpers.ts'
import { SPEAKER_IDS } from './users.ts'

type Talk = {
  type: string
  category?: string
  ko: string
  en: string
  speaker: number
  room?: number
  date?: string
  start?: string
  end?: string
}

const TYPES: [ko: string, en: string][] = [
  ['세션', 'Session'],
  ['키노트', 'Keynote'],
  ['튜토리얼', 'Tutorial'],
  ['스프린트', 'Sprint'],
  ['딥다이브', 'Deep Dive'],
]
const CATEGORIES: [ko: string, en: string][] = [
  ['웹', 'Web'],
  ['데이터', 'Data'],
  ['언어', 'Language'],
  ['커뮤니티', 'Community'],
]
const ROOMS: [ko: string, en: string][] = [
  ['대강당', 'Main Hall'],
  ['101호', 'Room 101'],
  ['102호', 'Room 102'],
]

const DAY_1 = '2026-08-15'
const DAY_2 = '2026-08-16'
const TALKS_2026: Talk[] = [
  {
    type: '키노트',
    ko: '파이썬과 함께 자란 커뮤니티',
    en: 'A Community That Grew with Python',
    speaker: 4,
    room: 0,
    date: DAY_1,
    start: '10:00',
    end: '10:40',
  },
  { type: '키노트', ko: '다음 십 년의 파이썬', en: 'Python for the Next Decade', speaker: 5, room: 0, date: DAY_2, start: '10:00', end: '10:40' },
  {
    type: '세션',
    category: '웹',
    ko: '비동기 웹 서버 처음부터 만들기',
    en: 'Building an Async Web Server from Scratch',
    speaker: ADMIN_ID,
    room: 0,
    date: DAY_1,
    start: '11:00',
    end: '11:40',
  },
  {
    type: '세션',
    category: '데이터',
    ko: '천만 행을 노트북에서 다루기',
    en: 'Ten Million Rows on a Laptop',
    speaker: 6,
    room: 1,
    date: DAY_1,
    start: '11:00',
    end: '11:40',
  },
  {
    type: '세션',
    category: '언어',
    ko: '타입 힌트로 리팩터링하기',
    en: 'Refactoring with Type Hints',
    speaker: 7,
    room: 2,
    date: DAY_1,
    start: '11:00',
    end: '11:40',
  },
  {
    type: '세션',
    category: '언어',
    ko: '제너레이터 깊이 이해하기',
    en: 'Generators in Depth',
    speaker: 8,
    room: 0,
    date: DAY_1,
    start: '13:30',
    end: '14:10',
  },
  {
    type: '세션',
    category: '커뮤니티',
    ko: '첫 오픈소스 기여를 돕는 법',
    en: 'Helping First-Time Contributors',
    speaker: 9,
    room: 1,
    date: DAY_1,
    start: '13:30',
    end: '14:10',
  },
  {
    type: '세션',
    category: '웹',
    ko: '장고 모델을 작게 유지하기',
    en: 'Keeping Django Models Small',
    speaker: 10,
    room: 2,
    date: DAY_1,
    start: '13:30',
    end: '14:10',
  },
  {
    type: '세션',
    category: '데이터',
    ko: '재현 가능한 데이터 파이프라인',
    en: 'Reproducible Data Pipelines',
    speaker: 11,
    room: 0,
    date: DAY_2,
    start: '11:00',
    end: '11:40',
  },
  {
    type: '세션',
    category: '언어',
    ko: '패키징의 현재와 미래',
    en: 'Packaging Today and Tomorrow',
    speaker: ADMIN_ID,
    room: 1,
    date: DAY_2,
    start: '11:00',
    end: '11:40',
  },
  {
    type: '세션',
    category: '웹',
    ko: '테스트가 느릴 때 살펴볼 것들',
    en: 'What to Check When Tests Are Slow',
    speaker: 6,
    room: 2,
    date: DAY_2,
    start: '13:30',
    end: '14:10',
  },
  { type: '세션', category: '커뮤니티', ko: '지역 모임을 오래 이어 가는 법', en: 'Sustaining a Local Meetup', speaker: 7 },
  { type: '튜토리얼', ko: '파이썬으로 시작하는 데이터 시각화', en: 'Getting Started with Data Visualization', speaker: 8 },
  { type: '튜토리얼', ko: '나만의 CLI 도구 만들기', en: 'Build Your Own CLI Tool', speaker: 9 },
  { type: '스프린트', ko: '한국어 문서 번역 스프린트', en: 'Korean Documentation Sprint', speaker: 10 },
  { type: '딥다이브', ko: 'CPython 객체 모델 들여다보기', en: 'Inside the CPython Object Model', speaker: 11 },
]
const DAY_2025 = '2025-08-16'
const TALKS_2025: Talk[] = [
  { type: '키노트', ko: '함께 만드는 파이썬', en: 'Building Python Together', speaker: 4, room: 0, date: DAY_2025, start: '10:00', end: '10:40' },
  {
    type: '세션',
    category: '웹',
    ko: '작은 API 서버 운영기',
    en: 'Running a Small API Server',
    speaker: 5,
    room: 0,
    date: DAY_2025,
    start: '11:00',
    end: '11:40',
  },
  {
    type: '세션',
    category: '데이터',
    ko: '데이터프레임 성능 이야기',
    en: 'DataFrame Performance Stories',
    speaker: 6,
    room: 1,
    date: DAY_2025,
    start: '11:00',
    end: '11:40',
  },
  {
    type: '세션',
    category: '언어',
    ko: '데코레이터 다시 보기',
    en: 'Decorators Revisited',
    speaker: 7,
    room: 2,
    date: DAY_2025,
    start: '13:30',
    end: '14:10',
  },
  { type: '튜토리얼', ko: '처음 만나는 파이썬', en: 'First Steps in Python', speaker: 8 },
]

const seedTalks = (event: string, year: number, talks: Talk[]) => {
  const key = (kind: string, name: string | number) => `${kind}:${year}:${name}`
  for (const [ko, en] of TYPES) db.presentationTypes.insert({ ...seedRow(key('type', ko)), event, name_ko: ko, name_en: en })
  for (const [ko, en] of CATEGORIES) {
    db.presentationCategories.insert({ ...seedRow(key('category', ko)), type: seedId(key('type', '세션')), name_ko: ko, name_en: en })
  }
  for (const [order, [ko, en]] of ROOMS.entries()) db.rooms.insert({ ...seedRow(key('room', order)), event, name_ko: ko, name_en: en, order })

  for (const [index, talk] of talks.entries()) {
    const presentation = db.presentations.insert({
      ...seedRow(key('presentation', index)),
      type: seedId(key('type', talk.type)),
      categories: talk.category ? [seedId(key('category', talk.category))] : [],
      title_ko: talk.ko,
      title_en: talk.en,
      summary_ko: `"${talk.ko}" 발표의 요약입니다.`,
      summary_en: `A short summary of "${talk.en}".`,
      description_ko: `## 발표 소개\n\n**${talk.ko}** 발표의 mock 설명입니다.\n\n- 대상: 파이썬을 써 본 누구나\n- 난이도: 중급\n\n\`\`\`python\nprint("안녕하세요, 파이콘!")\n\`\`\``,
      description_en: `## About this talk\n\nMock description of **${talk.en}**.\n\n- Audience: anyone who has used Python\n- Level: intermediate\n\n\`\`\`python\nprint("Hello, PyCon!")\n\`\`\``,
      slideshow_url: null,
      public_slideshow_file: null,
      image: null,
    })
    db.speakers.insert({
      ...seedRow(key('speaker', index)),
      presentation: presentation.id,
      user: talk.speaker,
      image: null,
      biography_ko: '파이썬으로 일하고 파이썬으로 노는 개발자입니다.',
      biography_en: 'A developer who works and plays with Python.',
    })
    if (talk.room !== undefined) {
      db.roomSchedules.insert({
        ...seedRow(key('schedule', index)),
        room: seedId(key('room', talk.room)),
        presentation: presentation.id,
        start_at: `${talk.date}T${talk.start}:00+09:00`,
        end_at: `${talk.date}T${talk.end}:00+09:00`,
      })
    }
  }
}

const TIERS: { ko: string; en: string; sponsors: string[] }[] = [
  { ko: '키스톤', en: 'Keystone', sponsors: ['가나다 소프트'] },
  { ko: '골드', en: 'Gold', sponsors: ['라마바 클라우드', '사아자 데이터'] },
  { ko: '커뮤니티', en: 'Community', sponsors: ['차카타 모임', '파하 스터디', '도레미 랩'] },
]
const COLORS = ['#3776AB', '#B68900', '#2E7D32', '#6A1B9A', '#AD1457', '#00695C']

const seedSponsors = (event: string, year: number) => {
  const tag = db.sponsorTags.insert({ ...seedRow(`sponsor-tag:${year}`), event, name_ko: '채용 중', name_en: 'Hiring', color: '#3498db' })
  let index = 0
  for (const [order, { ko, en, sponsors }] of TIERS.entries()) {
    const tier = db.sponsorTiers.insert({ ...seedRow(`tier:${year}:${ko}`), event, name_ko: ko, name_en: en, order })
    for (const name of sponsors) {
      const logo = seedImage({ name: `sponsor-${year}-${index}`, label: name, background: COLORS[index % COLORS.length], height: 160 })
      db.sponsors.insert({
        ...seedRow(`sponsor:${year}:${name}`),
        event,
        logo_ko: logo,
        logo_en: null,
        name_ko: name,
        name_en: `Sponsor ${index + 1}`,
        description_ko: `**${name}**의 mock 소개입니다.`,
        description_en: `Mock introduction of **Sponsor ${index + 1}**.`,
        tiers: [tier.id],
        tags: index % 2 === 0 ? [tag.id] : [],
        fixed_at: null,
      })
      index += 1
    }
  }
}

export const seedEvents = () => {
  const organization = seedId('organization:pyconkr')
  for (const [id, year] of [
    [EVENT_2026, 2026],
    [EVENT_2025, 2025],
  ] as const) {
    db.events.insert({
      ...seedRow(`event:${year}`),
      organization,
      logo: seedImage({ name: `event-${year}`, label: `PyCon KR ${year}`, background: '#259299' }),
      name_ko: `파이콘 한국 ${year}`,
      name_en: `PyCon Korea ${year}`,
      event_start_at: `${year}-08-15T00:00:00+09:00`,
      event_end_at: `${year}-08-17T23:59:00+09:00`,
      // 대시보드에서 기간을 고르지 않아도 시드 주문이 보이도록 최근 두 달로 둔다.
      stats_start_date: dateDaysAgo(60),
      stats_end_date: dateDaysAgo(0),
    })
    seedTalks(id, year, year === 2026 ? TALKS_2026 : TALKS_2025)
    seedSponsors(id, year)
  }
  // 포털에서 발표자 이미지를 고를 수 있도록 본인이 올린 파일을 하나 둔다.
  seedImage({ name: 'my-upload', label: 'My upload', background: '#455A64', owner: ADMIN_ID })
  seedImage({ name: 'speaker-new-photo', label: 'New photo', background: '#00838F', width: 320, owner: SPEAKER_IDS[2] })
}
