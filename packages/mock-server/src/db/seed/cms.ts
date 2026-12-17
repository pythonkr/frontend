import { seedId } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'

import { seedRow } from './helpers.ts'

type PageContent = { ko: string; en?: string; css?: string }
type Node = {
  route: string
  ko: string
  en: string
  hide?: boolean
  link?: string
  sections?: PageContent[]
  topBanner?: boolean
  children?: Node[]
}

const COC_URL = 'https://pythonkr.github.io/pycon-code-of-conduct/ko/coc/a_intent_and_purpose.html'

const text = (title: string, body: string): PageContent[] => [{ ko: `# ${title}\n\n---\n\n${body}` }]
const productList = (title: string, group: string, category: string): PageContent[] => [
  {
    ko: `# ${title}\n\n---\n\n> mock 상품입니다. 실제로 결제되지 않습니다.\n\n<Shop__Feature__ProductList category_group="${group}" category="${category}" />`,
    en: `# ${title}\n\n---\n\n> These are mock products. You will not be charged.\n\n<Shop__Feature__ProductList category_group="${group}" category="${category}" />`,
  },
]
const sessionList = (event: string, type: string): PageContent[] => [
  { ko: `<Common__Components__Session__List event="${event}" types={["${type}"]} enableLink />` },
]
const timetable = (event: string): PageContent[] => [
  { ko: `# ${event} 시간표\n\n---\n\n<Common__Components__Session__TimeTable event="${event}" types={["세션", "키노트"]} rowHeight={5} />` },
]
const patrons = (year: number): PageContent[] => [
  { ko: `# 개인 후원자\n\n---\n\n<Shop__Feature__PatronList year="${year}" fallbackMessage="아직 후원자가 없습니다." />` },
]

/** 사이트에서 쓰는 주요 MDX 컴포넌트를 한 번씩 거치는 예시 */
const COMPONENT_EXAMPLES = `# MDX 컴포넌트 예시

---

| 항목 | 값 |
| --- | --- |
| 일자 | 2026.8.15 ~ 8.17 |
| 장소 | mock 컨벤션 센터 |

<Mui__material__Box sx={{ display: 'flex', gap: 1, my: 2 }}>
  <Mui__material__Chip label="컨퍼런스" color="primary" />
  <Mui__material__Chip label="튜토리얼" />
</Mui__material__Box>

<Common__Components__MDX__PrimaryStyledDetails summary="펼쳐 보기">
  접었다 펼 수 있는 내용입니다.
</Common__Components__MDX__PrimaryStyledDetails>

<Common__Components__MDX__FullWidthStyledButton link="/store/ticket">티켓 구매하기</Common__Components__MDX__FullWidthStyledButton>
`

const SITE_2026: Node = {
  route: '',
  ko: '파이콘 한국 2026',
  en: 'PyCon Korea 2026',
  sections: [
    { ko: '<Common__Components__MDX__PyConKR2026MainCover />' },
    {
      ko: '# 파이콘 한국 2026 (mock)\n\n이 화면은 mock 서버의 데이터로 그렸습니다. admin에서 페이지를 고치면 여기에 바로 반영됩니다.',
      en: '# PyCon Korea 2026 (mock)\n\nThis page is rendered from the mock server. Edit it in the admin and reload to see the change.',
    },
  ],
  children: [
    {
      route: 'about',
      ko: '파이콘 한국',
      en: 'About',
      sections: text('파이콘 한국', '파이콘 한국은 파이썬 사용자들이 모여 경험을 나누는 커뮤니티 행사입니다.'),
      children: [
        { route: 'components', ko: 'MDX 컴포넌트', en: 'MDX components', sections: [{ ko: COMPONENT_EXAMPLES }] },
        {
          route: 'terms-of-service',
          ko: '서비스 이용 약관',
          en: 'Terms of Service',
          hide: true,
          sections: text('서비스 이용 약관', 'mock 약관입니다.'),
        },
        {
          route: 'privacy-policy',
          ko: '개인 정보 처리 방침',
          en: 'Privacy Policy',
          hide: true,
          sections: text('개인 정보 처리 방침', 'mock 방침입니다.'),
        },
      ],
    },
    {
      route: 'session',
      ko: '세션',
      en: 'Sessions',
      sections: sessionList('파이콘 한국 2026', '세션'),
      children: [
        { route: 'schedules', ko: '세션 / 키노트 시간표', en: 'Timetable', sections: timetable('파이콘 한국 2026') },
        { route: 'keynotes', ko: '키노트 목록', en: 'Keynotes', sections: sessionList('파이콘 한국 2026', '키노트') },
        { route: 'sessions', ko: '세션 목록', en: 'Session list', sections: sessionList('파이콘 한국 2026', '세션') },
      ],
    },
    {
      route: 'program',
      ko: '프로그램',
      en: 'Programs',
      sections: text('프로그램', '튜토리얼, 스프린트, 딥다이브를 준비했습니다.'),
      children: [
        { route: 'tutorial', ko: '튜토리얼', en: 'Tutorials', sections: sessionList('파이콘 한국 2026', '튜토리얼') },
        { route: 'sprint', ko: '스프린트', en: 'Sprints', sections: sessionList('파이콘 한국 2026', '스프린트') },
        { route: 'deepdive', ko: '딥다이브', en: 'Deep dives', sections: sessionList('파이콘 한국 2026', '딥다이브') },
      ],
    },
    {
      route: 'store',
      ko: '구매하기',
      en: 'Store',
      sections: productList('티켓 구매', '2026', '티켓'),
      children: [
        { route: 'ticket', ko: '컨퍼런스 티켓', en: 'Conference tickets', sections: productList('컨퍼런스 티켓', '2026', '티켓') },
        { route: 'tutorial-ticket', ko: '튜토리얼 티켓', en: 'Tutorial tickets', sections: productList('튜토리얼 티켓', '2026', '튜토리얼') },
        {
          route: 'goods',
          ko: '굿즈',
          en: 'Goods',
          sections: [{ ko: '# 굿즈\n\n---\n\n<Shop__Feature__ProductImageCardList category_group="2026" category="굿즈" />' }],
        },
      ],
    },
    {
      route: 'sponsor',
      ko: '후원하기',
      en: 'Sponsor',
      sections: text('후원하기', '후원사 목록은 화면 아래에서 볼 수 있습니다.'),
      children: [{ route: 'patron', ko: '개인 후원자', en: 'Patrons', sections: patrons(new Date().getFullYear()) }],
    },
    { route: 'coc', ko: '행동 강령', en: 'Code of Conduct', link: COC_URL },
  ],
}

const ORDER_HISTORY: PageContent[] = [{ ko: '# 주문 내역\n\n---\n\n<Shop__Common__UserSignInAccount />\n\n<Shop__Feature__OrderList />' }]
const SITE_2025: Node = {
  route: '',
  ko: '홈',
  en: 'Home',
  sections: [{ ko: '# 파이콘 한국 2025 (mock)\n\n이 화면은 mock 서버의 데이터로 그렸습니다.', en: '# PyCon Korea 2025 (mock)' }],
  children: [
    { route: 'about', ko: '파이콘 한국', en: 'About', topBanner: true, sections: text('파이콘 한국', '파이썬 커뮤니티 행사입니다.') },
    {
      route: 'sessions',
      ko: '세션',
      en: 'Sessions',
      topBanner: true,
      sections: sessionList('파이콘 한국 2025', '세션'),
      children: [
        { route: 'timetable', ko: '세션 시간표', en: 'Timetable', topBanner: true, sections: timetable('파이콘 한국 2025') },
        { route: 'keynote', ko: '키노트 목록', en: 'Keynotes', topBanner: true, sections: sessionList('파이콘 한국 2025', '키노트') },
      ],
    },
    {
      route: 'store',
      ko: '구매하기',
      en: 'Store',
      topBanner: true,
      sections: productList('티켓 구매', '2026', '티켓'),
      children: [
        { route: 'ticket', ko: '티켓 구매하기', en: 'Tickets', topBanner: true, sections: productList('티켓 구매', '2026', '티켓') },
        { route: 'cart', ko: '장바구니', en: 'Cart', topBanner: true, sections: [{ ko: '<Shop__Feature__CartStatus />' }] },
        { route: 'order-histories', ko: '주문 내역', en: 'Orders', topBanner: true, sections: ORDER_HISTORY },
        {
          route: 'thank-you-for-your-purchase',
          ko: '구매해주셔서 감사합니다!',
          en: 'Thank you!',
          hide: true,
          sections: [{ ko: '<Common__Components__MDX__Confetti />\n\n# 구매해주셔서 감사합니다!' }],
        },
      ],
    },
    { route: 'order-histories', ko: '주문 내역', en: 'Orders', topBanner: true, sections: ORDER_HISTORY },
    { route: 'patron', ko: '개인 후원자', en: 'Patrons', topBanner: true, sections: patrons(new Date().getFullYear()) },
  ],
}

const seedNode = (node: Node, domainGroup: string, parent: string | null, order: number, path: string) => {
  const key = `${domainGroup}:${path}`
  let page: string | null = null
  if (node.sections) {
    page = db.pages.insert({
      ...seedRow(`page:${key}`),
      title_ko: node.ko,
      title_en: node.en,
      subtitle_ko: node.ko,
      subtitle_en: node.en,
      css: null,
      show_top_title_banner: node.topBanner ?? false,
      show_bottom_sponsor_banner: true,
    }).id
    for (const [index, { ko, en, css }] of node.sections.entries()) {
      db.sections.insert({ ...seedRow(`section:${key}:${index}`), page, order: index, css: css ?? null, body_ko: ko, body_en: en ?? null })
    }
  }
  const { id } = db.sitemaps.insert({
    ...seedRow(`sitemap:${key}`),
    domain_group: domainGroup,
    parent_sitemap: parent,
    route_code: node.route,
    order,
    page,
    external_link: node.link ?? null,
    name_ko: node.ko,
    name_en: node.en,
    hide: node.hide ?? false,
  })
  node.children?.forEach((child, index) => seedNode(child, domainGroup, id, index, `${path}/${child.route}`))
}

export const seedCms = () => {
  for (const [year, site] of [
    [2026, SITE_2026],
    [2025, SITE_2025],
  ] as const) {
    const name = `domain-group:${year}`
    db.domainGroups.insert({ ...seedRow(name), name: `파이콘 한국 ${year} 홈페이지`, domains: [`${year}.pycon.kr`] })
    seedNode(site, seedId(name), null, 0, '')
  }
}
