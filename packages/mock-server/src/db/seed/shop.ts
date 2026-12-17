import { fromNow, seedId } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { OptionGroupRow, OrderProduct, ProductRow } from '#mock/db/types.ts'
import { optionsOf, purchasedOrders } from '#mock/domain/shop.ts'
import type { OrderProductItemStatus, PaymentHistoryStatus } from '@frontend/shop/schemas'

import { daysAgo, EVENT_2025, EVENT_2026, seedImage, seedRow } from './helpers.ts'
import { ATTENDEE_IDS, BUYER_ID, contactOf } from './users.ts'

/** 재고는 0이 무제한, 음수가 품절이다(백엔드 관례). */
type SeedOption = { ko: string; en: string; price?: number; stock?: number }
type SeedOptionGroup = { ko: string; en: string; options?: SeedOption[]; pattern?: string } & Partial<OptionGroupRow>
type SeedProduct = { key: string; ko: string; en: string; category: string; price: number; groups?: SeedOptionGroup[] } & Partial<ProductRow>

const CATEGORIES = [
  { key: 'ticket', group: '2026', name: '티켓', is_ticket: true, event: EVENT_2026 },
  { key: 'tutorial', group: '2026', name: '튜토리얼', is_ticket: true, event: EVENT_2026 },
  { key: 'goods', group: '2026', name: '굿즈', is_ticket: false, event: null },
  { key: 'ticket-2025', group: '2025', name: '티켓', is_ticket: true, event: EVENT_2025 },
]

const SHIRT_SIZE: SeedOptionGroup = {
  ko: '티셔츠 사이즈',
  en: 'T-shirt size',
  min_quantity_per_product: 1,
  placeholder_mode: 'required',
  options: [
    { ko: 'S', en: 'S' },
    { ko: 'M', en: 'M' },
    { ko: 'L', en: 'L' },
    { ko: '2XL', en: '2XL', price: 2000 },
    { ko: '4XL', en: '4XL', stock: -1 },
  ],
}
const NAME_TAG: SeedOptionGroup = {
  ko: '이름표에 적을 이름',
  en: 'Name on badge',
  is_custom_response: true,
  pattern: '.{1,20}',
  min_quantity_per_product: 1,
}

const PRODUCTS: SeedProduct[] = [
  {
    key: 'regular',
    ko: '일반 티켓',
    en: 'Regular ticket',
    category: 'ticket',
    price: 55000,
    stock: 500,
    max_quantity_per_user: 5,
    groups: [SHIRT_SIZE, NAME_TAG],
  },
  {
    key: 'patron',
    ko: '개인 후원 티켓',
    en: 'Patron ticket',
    category: 'ticket',
    price: 100000,
    donation_allowed: true,
    donation_min_price: 0,
    donation_max_price: 1000000,
    groups: [SHIRT_SIZE],
  },
  { key: 'student', ko: '학생 티켓', en: 'Student ticket', category: 'ticket', price: 30000, stock: -1 },
  {
    key: 'early-bird',
    ko: '얼리버드 티켓',
    en: 'Early bird',
    category: 'ticket',
    price: 45000,
    orderable_ends_at: daysAgo(30),
    refundable_ends_at: daysAgo(20),
  },
  { key: 'free', ko: '초대 티켓', en: 'Invitation ticket', category: 'ticket', price: 0, max_quantity_per_user: 1 },
  { key: 'tutorial', ko: '데이터 시각화 튜토리얼', en: 'Data visualization tutorial', category: 'tutorial', price: 20000, stock: 20 },
  { key: 'mug', ko: '파이콘 머그컵', en: 'PyCon mug', category: 'goods', price: 12000 },
  { key: 'sticker', ko: '스티커 묶음', en: 'Sticker pack', category: 'goods', price: 3000, refundable_ends_at: null },
  {
    key: 'ticket-2025',
    ko: '2025 일반 티켓',
    en: '2025 regular ticket',
    category: 'ticket-2025',
    price: 50000,
    visible_ends_at: daysAgo(80),
    orderable_ends_at: daysAgo(80),
    refundable_ends_at: daysAgo(80),
  },
]

const productId = (key: string) => seedId(`product:${key}`)

const seedCatalog = () => {
  for (const [priority, name] of ['2026', '2025'].entries()) db.categoryGroups.insert({ ...seedRow(`category-group:${name}`), name, priority })
  for (const [priority, { key, group, name, is_ticket, event }] of CATEGORIES.entries()) {
    db.categories.insert({ ...seedRow(`shop-category:${key}`), group: seedId(`category-group:${group}`), name, priority, is_ticket, event })
  }
  const tag = db.tags.insert({ ...seedRow('shop-tag:limited'), name_ko: '한정 수량', name_en: 'Limited', stock: 0, max_quantity_per_user: 0 })

  for (const [priority, { key, ko, en, category, groups = [], ...overrides }] of PRODUCTS.entries()) {
    const product = db.products.insert({
      ...seedRow(`product:${key}`),
      name_ko: ko,
      name_en: en,
      description_ko: `**${ko}**의 mock 설명입니다.`,
      description_en: `Mock description of **${en}**.`,
      image: seedImage({ name: `product-${key}`, label: en, background: category === 'goods' ? '#B0552F' : '#3B5998' }),
      stock: 0,
      max_quantity_per_user: 0,
      visible_starts_at: daysAgo(120),
      visible_ends_at: fromNow({ days: 365 }),
      orderable_starts_at: daysAgo(120),
      orderable_ends_at: fromNow({ days: 180 }),
      refundable_ends_at: fromNow({ days: 150 }),
      category: seedId(`shop-category:${category}`),
      priority,
      donation_allowed: false,
      donation_min_price: 0,
      donation_max_price: 0,
      tag_set: overrides.stock ? [tag.id] : [],
      ...overrides,
    })
    for (const [groupPriority, { ko: groupKo, en: groupEn, options = [], pattern, ...groupOverrides }] of groups.entries()) {
      const groupKey = `option-group:${key}:${groupKo}`
      const group = db.optionGroups.insert({
        ...seedRow(groupKey),
        product: product.id,
        priority: groupPriority,
        name_ko: groupKo,
        name_en: groupEn,
        min_quantity_per_product: 0,
        max_quantity_per_product: 1,
        max_quantity_per_user: 0,
        visible_starts_at: null,
        visible_ends_at: null,
        orderable_starts_at: null,
        orderable_ends_at: null,
        is_custom_response: false,
        custom_response_pattern: pattern ?? null,
        response_modifiable_ends_at: null,
        placeholder_mode: 'hidden',
        ...groupOverrides,
      })
      for (const [optionPriority, option] of options.entries()) {
        db.options.insert({
          ...seedRow(`${groupKey}:${option.ko}`),
          group: group.id,
          priority: optionPriority,
          name_ko: option.ko,
          name_en: option.en,
          max_quantity_per_user: 0,
          additional_price: option.price ?? 0,
          stock: option.stock ?? 0,
        })
      }
    }
  }
}

type SeedItem = { product: string; status: OrderProductItemStatus; donation?: number; message?: string; tags?: string[]; usedAt?: string }

const makeItem = (
  orderKey: string,
  index: number,
  userId: number,
  { product: key, status, donation = 0, message, tags = [], usedAt }: SeedItem
): OrderProduct => {
  const product = db.products.get(productId(key))!
  const { name, phone, email } = contactOf(userId)
  const options = db.optionGroups
    .all()
    .filter((group) => group.product === product.id)
    .map((group) => {
      const choices = optionsOf(group.id).filter(({ stock }) => stock >= 0)
      const option = group.is_custom_response ? undefined : choices[(userId + index) % choices.length]
      return {
        price: option?.additional_price ?? 0,
        relation: {
          id: seedId(`${orderKey}:${index}:${group.id}`),
          product_option_group: group.id,
          product_option: option?.id ?? null,
          custom_response: group.is_custom_response ? name : null,
        },
      }
    })
  return {
    id: seedId(`${orderKey}:${index}`),
    product: product.id,
    status,
    price: options.reduce((total, { price }) => total + price, product.price),
    donation_price: donation,
    options: options.map(({ relation }) => relation),
    ticket_info: db.categories.get(product.category)?.is_ticket
      ? { name, phone, email, organization: null, contribution_message: message ?? null }
      : null,
    tags,
    used_at: status === 'used' ? (usedAt ?? daysAgo(0, 9)) : null,
    certificate_issued: false,
  }
}

const seedOrder = (key: string, userId: number, paidAt: string, items: SeedItem[]) => {
  const orderKey = `order:${key}`
  const products = items.map((item, index) => makeItem(orderKey, index, userId, item))
  const priceOf = (rows: OrderProduct[]) => rows.reduce((total, item) => total + item.price + item.donation_price, 0)
  const impId = `imp_mock_${key}`
  const payment = (name: string, status: PaymentHistoryStatus, price: number, created_at: string) => ({
    id: seedId(`${orderKey}:payment:${name}`),
    imp_id: impId,
    status,
    price,
    created_at,
  })
  const payment_histories = [payment('paid', 'completed', priceOf(products), paidAt)]
  const remaining = products.filter(({ status }) => status !== 'refunded')
  if (remaining.length < products.length) {
    const refundedAt = new Date(Date.parse(paidAt) + 60 * 60 * 1000).toISOString()
    payment_histories.push(payment('refunded', remaining.length ? 'partial_refunded' : 'refunded', priceOf(remaining), refundedAt))
  }
  const first = db.products.get(products[0].product)!
  const rest = products.length - 1
  db.orders.insert({
    ...seedRow(orderKey, paidAt, userId),
    user: userId,
    name_ko: `${first.name_ko}${rest ? ` 외 ${rest}개` : ''}`,
    name_en: `${first.name_en}${rest ? ` and ${rest} more` : ''}`,
    is_single: false,
    merchant_uid: `mock.${key}`,
    customer_info: { ...contactOf(userId), organization: null },
    products,
    payment_histories,
  })
}

export const seedShop = () => {
  seedCatalog()
  const vip = db.orderProductTags.insert({ ...seedRow('order-tag:vip'), code: 'vip', name: '초청 인사', priority: 0 })
  db.orderProductTags.insert({ ...seedRow('order-tag:staff'), code: 'staff', name: '운영진', priority: 1 })

  // 로그인 화면의 "구매 내역이 있는 참가자": 환불 가능 / 부분 환불 / 전체 환불 / 사용 완료(확인서 발급 가능)를 하나씩
  seedOrder('buyer-1', BUYER_ID, daysAgo(3), [
    { product: 'regular', status: 'paid' },
    { product: 'mug', status: 'paid' },
  ])
  seedOrder('buyer-2', BUYER_ID, daysAgo(10), [
    { product: 'patron', status: 'paid', donation: 50000, message: '파이콘을 응원합니다!' },
    { product: 'sticker', status: 'refunded' },
  ])
  seedOrder('buyer-3', BUYER_ID, daysAgo(20), [{ product: 'tutorial', status: 'refunded' }])
  seedOrder('buyer-4', BUYER_ID, daysAgo(85), [{ product: 'ticket-2025', status: 'used', usedAt: daysAgo(82) }])

  // 대시보드와 주문 목록(페이지 나누기 포함)을 채우는 주문
  for (let index = 0; index < 60; index += 1) {
    const userId = ATTENDEE_IDS[index % ATTENDEE_IDS.length]
    const status: OrderProductItemStatus = index % 9 === 0 ? 'refunded' : index % 4 === 0 ? 'used' : 'paid'
    const usedAt = daysAgo(index % 2, 8 + (index % 5))
    const isPatron = index % 5 === 0
    seedOrder(`bulk-${index}`, userId, daysAgo(index % 2 === 0 ? index : 60 - index, 9 + (index % 12)), [
      {
        product: isPatron ? 'patron' : 'regular',
        status,
        usedAt,
        donation: isPatron ? 10000 * (1 + (index % 7)) : 0,
        message: isPatron ? '좋은 행사 만들어 주셔서 감사합니다.' : undefined,
        tags: index % 10 === 0 ? [vip.id] : [],
      },
    ])
  }
  if (purchasedOrders().length === 0) throw new Error('시드 주문이 만들어지지 않았습니다.')
}
