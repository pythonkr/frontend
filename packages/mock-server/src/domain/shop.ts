import { randomUUID } from 'node:crypto'

import { baseRow, now, tr } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { CustomerInfoData, OptionGroupRow, OptionRow, OrderOption, OrderProduct, OrderRow, ProductRow } from '#mock/db/types.ts'
import { invalid, type Lang, notFound } from '#mock/http.ts'
import type {
  Cart,
  CartItemAppendRequest,
  CertificateStatus,
  OptionGroup,
  OrderProductItem,
  OrderProductItemStatus,
  PaymentHistoryStatus,
  Product,
} from '@frontend/shop/schemas'

import { fileUrl } from './files.ts'

const SOLD_STATUSES: OrderProductItemStatus[] = ['paid', 'used']
const PHONE_PATTERN = /^(\d{3}-\d{3,4}-\d{4}|\+\d{9,14})$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const byPriority = (a: { priority: number; name_ko: string }, b: { priority: number; name_ko: string }) =>
  a.priority - b.priority || a.name_ko.localeCompare(b.name_ko)

const isWithin = (startsAt: string | null, endsAt: string | null) => {
  const current = Date.now()
  return (!startsAt || Date.parse(startsAt) <= current) && (!endsAt || current <= Date.parse(endsAt))
}

// ---- 주문 조회 ------------------------------------------------------------

export const isPurchased = (order: OrderRow) => order.payment_histories.length > 0
export const purchasedOrders = () => db.orders.all().filter(isPurchased)
export const findCart = (userId: number) => db.orders.all().find((order) => order.user === userId && !order.is_single && !isPurchased(order))
export const currentPayment = (order: OrderRow) => order.payment_histories.at(-1)
export const currentStatus = (order: OrderRow): PaymentHistoryStatus => currentPayment(order)?.status ?? 'pending'
export const currentPaidPrice = (order: OrderRow) => currentPayment(order)?.price ?? 0
export const latestImpId = (order: OrderRow) => currentPayment(order)?.imp_id ?? null
export const firstPaidAt = (order: OrderRow) => order.payment_histories[0]?.created_at ?? null
export const firstPaidPrice = (order: OrderRow) => sum(order.products.map(({ price, donation_price }) => price + donation_price))
export const categoryOf = (productId: string) => db.categories.get(db.products.get(productId)?.category)

// ---- 재고 ----------------------------------------------------------------

const soldProducts = () => purchasedOrders().flatMap((order) => order.products.filter(({ status }) => SOLD_STATUSES.includes(status)))
export const productSoldCount = (productId: string) => soldProducts().filter(({ product }) => product === productId).length
export const optionSoldCount = (optionId: string) =>
  sum(soldProducts().map(({ options }) => options.filter(({ product_option }) => product_option === optionId).length))
export const tagSoldCount = (tagId: string) => soldProducts().filter(({ product }) => db.products.get(product)?.tag_set.includes(tagId)).length
/** 재고 0은 무제한을 뜻한다. */
export const leftoverStock = (stock: number, soldCount: number) => (stock === 0 ? null : stock - soldCount)

const purchasedByUser = (userId: number | undefined) =>
  purchasedOrders()
    .filter(({ user }) => user === userId)
    .flatMap(({ products }) => products.filter(({ status }) => SOLD_STATUSES.includes(status)))

export const optionGroupsOf = (productId: string) =>
  db.optionGroups
    .all()
    .filter(({ product }) => product === productId)
    .sort(byPriority)
export const optionsOf = (groupId: string) =>
  db.options
    .all()
    .filter(({ group }) => group === groupId)
    .sort(byPriority)

export const productStatus = (product: ProductRow) => {
  if (!isWithin(product.visible_starts_at, product.visible_ends_at)) return 'out_of_visible_period'
  return isWithin(product.orderable_starts_at, product.orderable_ends_at) ? 'active' : 'out_of_orderable_period'
}

// ---- 응답 변환 ------------------------------------------------------------

const toOptionGroupDto = (product: ProductRow, group: OptionGroupRow, lang: Lang, owned: OrderProduct[]): OptionGroup => {
  const productLeftover = leftoverStock(product.stock, productSoldCount(product.id))
  const ownedOptions = owned.flatMap(({ options }) => options)
  const leftoverPerUser = (limit: number, isMatched: (option: OrderOption) => boolean) =>
    limit === 0 ? null : Math.max(0, limit - ownedOptions.filter(isMatched).length)
  const info = {
    product_max_quantity_per_user: product.max_quantity_per_user || null,
    product_leftover_stock: productLeftover,
    option_group_max_quantity_per_user: group.max_quantity_per_user || null,
  }

  const common = {
    id: group.id,
    name: tr(group, 'name', lang),
    min_quantity_per_product: group.min_quantity_per_product,
    max_quantity_per_product: group.max_quantity_per_product,
    max_quantity_per_user: group.max_quantity_per_user,
    placeholder_mode: group.placeholder_mode,
    visible_starts_at: group.visible_starts_at,
    visible_ends_at: group.visible_ends_at,
    orderable_starts_at: group.orderable_starts_at,
    orderable_ends_at: group.orderable_ends_at,
    leftover_stock_per_user: leftoverPerUser(group.max_quantity_per_user, ({ product_option_group }) => product_option_group === group.id),
    leftover_stock_info: info,
    options: optionsOf(group.id).map((option) => {
      const optionLeftover = leftoverStock(option.stock, optionSoldCount(option.id))
      return {
        id: option.id,
        name: tr(option, 'name', lang),
        additional_price: option.additional_price,
        max_quantity_per_user: option.max_quantity_per_user,
        leftover_stock: optionLeftover,
        leftover_stock_per_user: leftoverPerUser(option.max_quantity_per_user, ({ product_option }) => product_option === option.id),
        leftover_stock_info: {
          ...info,
          option_max_quantity_per_user: option.max_quantity_per_user || null,
          option_leftover_stock: optionLeftover,
        },
      }
    }),
  }
  return group.is_custom_response
    ? { ...common, is_custom_response: true, custom_response_pattern: group.custom_response_pattern ?? '.*' }
    : { ...common, is_custom_response: false, custom_response_pattern: null }
}

/** 무제한 재고는 백엔드처럼 null로 내려간다(프론트 타입은 number로만 선언되어 있다). */
export type ProductDto = Omit<Product, 'leftover_stock'> & { leftover_stock: number | null }

export const toProductDto = (product: ProductRow, lang: Lang, origin: string, userId?: number): ProductDto => {
  const category = db.categories.get(product.category)
  const owned = purchasedByUser(userId)
  return {
    id: product.id,
    name: tr(product, 'name', lang),
    description: tr(product, 'description', lang) || null,
    image: fileUrl(product.image, origin),
    price: product.price,
    is_ticket: category?.is_ticket ?? false,
    orderable_starts_at: product.orderable_starts_at,
    orderable_ends_at: product.orderable_ends_at,
    refundable_ends_at: product.refundable_ends_at,
    category_group: db.categoryGroups.get(category?.group)?.name ?? '',
    category: category?.name ?? '',
    donation_allowed: product.donation_allowed,
    donation_min_price: product.donation_min_price,
    donation_max_price: product.donation_max_price,
    option_groups: optionGroupsOf(product.id)
      .filter((group) => isWithin(group.visible_starts_at, group.visible_ends_at))
      .map((group) => toOptionGroupDto(product, group, lang, owned)),
    leftover_stock: leftoverStock(product.stock, productSoldCount(product.id)),
    tag_names: product.tag_set.flatMap((id) => db.tags.get(id) ?? []).map((tag) => tr(tag, 'name', lang)),
  }
}

/** 결제·사용·환불 기한에 따라 이 상품을 환불할 수 없는 사유. 환불할 수 있으면 null */
export const notRefundableReason = (order: OrderRow, item: OrderProduct, checkDate = true): string | null => {
  if (!latestImpId(order) || !['completed', 'partial_refunded'].includes(currentStatus(order))) return '환불할 수 없는 주문입니다.'
  if (item.status === 'used') return '이미 사용한 상품은 환불할 수 없습니다.'
  if (item.status !== 'paid') return '결제 완료 상태인 상품만 환불할 수 있습니다.'
  if (item.price + item.donation_price <= 0) return '환불할 금액이 없습니다.'
  if (!checkDate) return null
  const endsAt = db.products.get(item.product)?.refundable_ends_at
  if (!endsAt) return '환불이 불가능한 상품입니다.'
  return Date.parse(endsAt) < Date.now() ? '환불 가능 기간이 지났습니다.' : null
}

const notFullyRefundableReason = (order: OrderRow, checkDate = true): string | null => {
  const remaining = order.products.filter(({ status }) => status !== 'refunded')
  if (remaining.length === 0) return '환불할 상품이 없습니다.'
  return remaining.map((item) => notRefundableReason(order, item, checkDate)).find((reason) => reason !== null) ?? null
}

const certificateStatus = (item: OrderProduct): CertificateStatus => {
  if (item.certificate_issued) return 'issued'
  const category = categoryOf(item.product)
  return item.status === 'used' && category?.is_ticket && category.event ? 'issuable' : 'not_issuable'
}

const scancodeUrl = (origin: string, token: string) => `${origin}/v1/shop/orders/scancode/?token=${token}`

const toOrderProductDto = (order: OrderRow, item: OrderProduct, lang: Lang, origin: string): OrderProductItem => {
  const product = db.products.get(item.product)
  const isTicket = categoryOf(item.product)?.is_ticket ?? false
  return {
    id: item.id,
    status: item.status,
    price: item.price,
    donation_price: item.donation_price,
    not_refundable_reason: notRefundableReason(order, item),
    scancode_url: isTicket ? scancodeUrl(origin, item.id) : null,
    is_ticket: isTicket,
    ticket_info: item.ticket_info,
    certificate_status: certificateStatus(item),
    product: {
      id: item.product,
      name: product ? tr(product, 'name', lang) : '',
      price: product?.price ?? 0,
      image: product?.image ?? null,
      donation_allowed: product?.donation_allowed ?? false,
    },
    options: item.options.flatMap((relation): OrderProductItem['options'] => {
      const group = db.optionGroups.get(relation.product_option_group)
      if (!group) return []
      const common = {
        id: group.id,
        name: tr(group, 'name', lang),
        response_modifiable_ends_at: group.response_modifiable_ends_at,
        placeholder_mode: group.placeholder_mode,
      }
      if (group.is_custom_response) {
        const product_option_group = { ...common, is_custom_response: true as const, custom_response_pattern: group.custom_response_pattern ?? '.*' }
        return [{ id: relation.id, product_option_group, product_option: null, custom_response: relation.custom_response ?? '' }]
      }
      const option = db.options.get(relation.product_option)
      if (!option) return []
      return [
        {
          id: relation.id,
          product_option_group: { ...common, is_custom_response: false, custom_response_pattern: null },
          product_option: { id: option.id, name: tr(option, 'name', lang), additional_price: option.additional_price },
          custom_response: null,
        },
      ]
    }),
  }
}

export const toOrderDto = (order: OrderRow, lang: Lang, origin: string): Cart & { scancode_url: string } => ({
  id: order.id,
  name: order[`name_${lang}`],
  // 프론트 타입은 string이지만 결제를 준비하기 전의 장바구니에서는 백엔드도 null을 내려준다.
  merchant_uid: order.merchant_uid as string,
  first_paid_at: firstPaidAt(order),
  first_paid_price: firstPaidPrice(order),
  current_paid_price: currentPaidPrice(order),
  current_status: currentStatus(order),
  not_fully_refundable_reason: notFullyRefundableReason(order),
  created_at: order.created_at,
  scancode_url: scancodeUrl(origin, order.id),
  payment_histories: order.payment_histories.map(({ price, status }) => ({ price, status })),
  products: order.products.map((item) => toOrderProductDto(order, item, lang, origin)),
  customer_info: order.customer_info,
})

// ---- 주문 검증 ------------------------------------------------------------

const validateContact = (info: { name?: string; phone?: string; email?: string } | undefined, prefix: string) => {
  if (!info?.name?.trim()) throw invalid('이름을 입력해주세요.', `${prefix}name`, 'required')
  if (!PHONE_PATTERN.test(info.phone ?? '')) throw invalid('전화번호 형식이 올바르지 않습니다.', `${prefix}phone`)
  if (!EMAIL_PATTERN.test(info.email ?? '')) throw invalid('유효한 이메일 주소를 입력하십시오.', `${prefix}email`)
}

export const validateCustomerInfo = (info: CustomerInfoData | undefined, prefix = ''): CustomerInfoData => {
  validateContact(info, prefix)
  const { name, phone, email, organization } = info!
  return { name, phone, email, organization: organization || null }
}

const buildOption = (group: OptionGroupRow, selected: CartItemAppendRequest['options'][number], owned: OrderProduct[]) => {
  const relation: OrderOption = { id: randomUUID(), product_option_group: group.id, product_option: null, custom_response: null }
  if (group.is_custom_response) {
    const response = selected.custom_response ?? ''
    if (!new RegExp(`^(?:${group.custom_response_pattern ?? '.*'})$`, 'u').test(response)) {
      throw invalid(`'${group.name_ko}' 답변 형식이 올바르지 않습니다.`, 'options')
    }
    return { relation: { ...relation, custom_response: response }, additionalPrice: 0 }
  }

  const option: OptionRow | undefined = optionsOf(group.id).find(({ id }) => id === selected.product_option)
  if (!option) throw invalid(`'${group.name_ko}'에서 선택한 옵션을 찾을 수 없습니다.`, 'options')
  const leftover = leftoverStock(option.stock, optionSoldCount(option.id))
  if (leftover !== null && leftover <= 0) throw invalid(`'${option.name_ko}' 옵션이 품절되었습니다.`, 'options')
  const ownedCount = owned.flatMap(({ options }) => options).filter(({ product_option }) => product_option === option.id).length
  if (option.max_quantity_per_user && ownedCount >= option.max_quantity_per_user) {
    throw invalid(`'${option.name_ko}' 옵션의 1인당 구매 가능 수량을 초과했습니다.`, 'options')
  }
  return { relation: { ...relation, product_option: option.id }, additionalPrice: option.additional_price }
}

/** 상품·옵션·재고·후원금·참가자 정보를 검증하고 주문 상품을 만든다. */
export const buildOrderProduct = (request: CartItemAppendRequest, userId: number): OrderProduct => {
  const product = db.products.get(request.product)
  if (!product || productStatus(product) === 'out_of_visible_period') throw invalid('상품을 찾을 수 없습니다.', 'product')
  if (productStatus(product) !== 'active') throw invalid('지금은 구매할 수 없는 상품입니다.', 'product')

  const leftover = leftoverStock(product.stock, productSoldCount(product.id))
  if (leftover !== null && leftover <= 0) throw invalid('상품이 품절되었습니다.', 'product')

  const inCart = findCart(userId)?.products ?? []
  const owned = [...purchasedByUser(userId), ...inCart]
  if (product.max_quantity_per_user && owned.filter((item) => item.product === product.id).length >= product.max_quantity_per_user) {
    throw invalid('1인당 구매 가능 수량을 초과했습니다.', 'product')
  }

  const donation = request.donation_price ?? 0
  if (!product.donation_allowed && donation > 0) throw invalid('추가 후원을 받지 않는 상품입니다.', 'donation_price')
  if (product.donation_allowed && (donation < product.donation_min_price || donation > product.donation_max_price)) {
    throw invalid(`후원 금액은 ${product.donation_min_price}원 이상 ${product.donation_max_price}원 이하여야 합니다.`, 'donation_price')
  }

  const isTicket = categoryOf(product.id)?.is_ticket ?? false
  if (isTicket) validateContact(request.ticket_info, 'ticket_info.')

  const requested = request.options ?? []
  const built = optionGroupsOf(product.id).flatMap((group) => {
    // 선택하지 않은 선택형 그룹은 product_option이 null로 온다.
    const selected = requested.filter(
      (option) => option.product_option_group === group.id && (group.is_custom_response ? option.custom_response !== null : option.product_option)
    )
    if (selected.length < group.min_quantity_per_product) throw invalid(`'${group.name_ko}' 옵션을 선택해주세요.`, 'options')
    if (group.max_quantity_per_product && selected.length > group.max_quantity_per_product) {
      throw invalid(`'${group.name_ko}' 옵션은 ${group.max_quantity_per_product}개까지 선택할 수 있습니다.`, 'options')
    }
    return selected.map((option) => buildOption(group, option, owned))
  })

  return {
    id: randomUUID(),
    product: product.id,
    status: 'pending',
    price: product.price + sum(built.map(({ additionalPrice }) => additionalPrice)),
    donation_price: donation,
    options: built.map(({ relation }) => relation),
    ticket_info: isTicket
      ? {
          name: request.ticket_info!.name,
          phone: request.ticket_info!.phone,
          email: request.ticket_info!.email,
          organization: request.ticket_info!.organization || null,
          contribution_message: request.ticket_info!.contribution_message || null,
        }
      : null,
    tags: [],
    used_at: null,
    certificate_issued: false,
  }
}

// ---- 주문 변경 ------------------------------------------------------------

export const createOrder = (userId: number, overrides: Partial<OrderRow> = {}): OrderRow =>
  db.orders.insert({
    ...baseRow(userId),
    user: userId,
    name_ko: '장바구니',
    name_en: 'Cart',
    is_single: false,
    merchant_uid: null,
    customer_info: null,
    products: [],
    payment_histories: [],
    ...overrides,
  })

const touch = (order: OrderRow) => {
  order.updated_at = now()
}

const addPayment = (order: OrderRow, status: PaymentHistoryStatus, price: number, impId: string | null, at = now()) => {
  order.payment_histories.push({ id: randomUUID(), imp_id: impId, status, price, created_at: at })
  touch(order)
}

/** 결제 전에 주문명과 merchant_uid를 정한다. 0원 주문은 백엔드처럼 바로 완료된다. */
export const prepareOrder = (order: OrderRow) => {
  const [first, ...rest] = [...order.products].sort((a, b) => b.price - a.price)
  const product = db.products.get(first.product)
  order.name_ko = `${product?.name_ko ?? ''}${rest.length ? ` 외 ${rest.length}개` : ''}`
  order.name_en = `${product?.name_en ?? product?.name_ko ?? ''}${rest.length ? ` and ${rest.length} more` : ''}`
  order.merchant_uid = `mock.${randomUUID().slice(0, 13)}`
  touch(order)
  if (firstPaidPrice(order) === 0) completePayment(order, null)
}

export const completePayment = (order: OrderRow, impId: string | null, at = now()) => {
  for (const item of order.products) item.status = 'paid'
  order.is_single = false
  addPayment(order, 'completed', firstPaidPrice(order), impId, at)
}

const refund = (order: OrderRow, items: OrderProduct[]) => {
  const price = currentPaidPrice(order) - sum(items.map((item) => item.price + item.donation_price))
  for (const item of items) item.status = 'refunded'
  const isFull = order.products.every(({ status }) => status === 'refunded')
  addPayment(order, isFull ? 'refunded' : 'partial_refunded', price, latestImpId(order))
}

export const refundOrder = (order: OrderRow, checkDate: boolean) => {
  const reason = notFullyRefundableReason(order, checkDate)
  if (reason) throw invalid(reason)
  refund(
    order,
    order.products.filter(({ status }) => status === 'paid')
  )
}

export const refundOrderProduct = (order: OrderRow, itemId: string, checkDate: boolean) => {
  const item = findOrderProduct(order, itemId)
  const reason = notRefundableReason(order, item, checkDate)
  if (reason) throw invalid(reason)
  refund(order, [item])
}

export const findOrderProduct = (order: OrderRow, itemId: string): OrderProduct => {
  const item = order.products.find(({ id }) => id === itemId)
  if (!item) throw notFound()
  return item
}
