import { isEmpty, isNullish, isNumber, isString } from 'remeda'

import type { Option, OptionGroup, Order, OrderProductItem, Product } from '@frontend/shop/schemas'

export { startPortOnePurchase } from './portone'

// 백엔드 PHONE_PATTERN과 동일.
export const PHONE_REGEX = /^([\d]{3}-[\d]{3,4}-[\d]{4}|\+[\d]{9,14})$/

// 티켓 참가자 정보를 react-hook-form에 담을 때의 필드명. 옵션 그룹 id(UUID)와 충돌하지 않도록 prefix 사용.
export const TICKET_FORM_FIELD = {
  name: '__ticket_name',
  organization: '__ticket_organization',
  email: '__ticket_email',
  phone: '__ticket_phone',
  contribution_message: '__ticket_contribution_message',
} as const

export const isTicketFormFieldKey = (key: string): boolean => key.startsWith('__ticket_')

export const getCustomResponsePattern = (optionGroup: Pick<OptionGroup, 'custom_response_pattern'>) => {
  const pattern = optionGroup.custom_response_pattern?.trim() ?? ''
  return isString(pattern) && !isEmpty(pattern) ? new RegExp(pattern, 'g') : undefined
}

// leftover_stock 이 null 이면 재고 무제한. 음수는 백엔드 데이터 이상이지만 품절로 취급.
export const isOptionSoldOut = (option: Pick<Option, 'leftover_stock'>): boolean => isNumber(option.leftover_stock) && option.leftover_stock <= 0

// 선택 가능한 옵션이 하나도 남지 않은 그룹. 옵션이 없는 그룹(자유 응답 등)은 품절로 보지 않는다.
export const isOptionGroupSoldOut = (group: Pick<OptionGroup, 'options'>): boolean => !isEmpty(group.options) && group.options.every(isOptionSoldOut)

export const isOrderProductOptionModifiable = (optionRel: OrderProductItem['options'][number]): boolean => {
  if (!optionRel.product_option_group.is_custom_response) return false
  if (isNullish(optionRel.product_option_group.response_modifiable_ends_at)) return false
  return new Date() <= new Date(optionRel.product_option_group.response_modifiable_ends_at)
}

export const getOrderProductOptionNotModifiableReason = (language: 'ko' | 'en', optionRel: OrderProductItem['options'][number]): string | null => {
  if (!optionRel.product_option_group.is_custom_response) {
    return language === 'ko' ? '추가 비용이 발생하는 옵션은 수정할 수 없어요.' : 'You cannot modify options that incur additional costs.'
  }
  if (isNullish(optionRel.product_option_group.response_modifiable_ends_at)) {
    return language === 'ko' ? '이 옵션은 수정할 수 없어요.' : 'This option cannot be modified.'
  }
  if (new Date() > new Date(optionRel.product_option_group.response_modifiable_ends_at)) {
    return language === 'ko' ? '옵션 수정 가능 기간이 종료되었어요.' : 'The modification period for this option has ended.'
  }
  return null
}

// 옵션 그룹에 인스턴스를 더 추가할 수 없는 사유 (한도/재고). orderable 기간 만료는 별도 헬퍼.
// null = 추가 가능.
export const getCannotAddMoreOptionGroupReason = (
  language: 'ko' | 'en',
  group: Pick<OptionGroup, 'max_quantity_per_product' | 'leftover_stock_per_user' | 'leftover_stock_info' | 'options'>,
  currentInstanceCount: number
): string | null => {
  // 그룹 단위 재고(leftover_stock_per_user)는 개별 옵션 품절을 반영하지 않으므로 별도로 확인.
  if (isOptionGroupSoldOut(group)) {
    return language === 'ko' ? '이 옵션은 모두 품절되어 선택할 수 없어요.' : 'All choices for this option are out of stock.'
  }
  // max_quantity_per_product = 0 → 무제한 sentinel
  if (group.max_quantity_per_product > 0 && currentInstanceCount >= group.max_quantity_per_product) {
    return language === 'ko'
      ? `이 옵션은 주문당 최대 ${group.max_quantity_per_product}개까지 선택할 수 있어요.`
      : `You can select up to ${group.max_quantity_per_product} of this option per order.`
  }
  const userLeftover = group.leftover_stock_per_user
  if (userLeftover === null || currentInstanceCount < userLeftover) return null

  // binding limit 식별
  const info = group.leftover_stock_info
  if (info.product_leftover_stock !== null && info.product_leftover_stock === userLeftover) {
    return language === 'ko' ? '상품 재고가 부족해 더 이상 선택할 수 없어요.' : 'Not enough product stock to select more.'
  }
  if (info.option_group_max_quantity_per_user !== null && info.option_group_max_quantity_per_user === userLeftover) {
    return language === 'ko' ? '이 옵션의 사용자당 구매 한도에 도달했어요.' : "You've reached the per-user limit for this option."
  }
  // product_max_quantity_per_user(상품 인당 한도)는 백엔드 leftover_stock_per_user 에서 제외돼 여기 binding 이 될 수 없음.
  return language === 'ko' ? '더 이상 선택할 수 없어요.' : 'Cannot select more.'
}

// 그룹의 orderable_* 가 null 이면 product 의 동일 필드로 fallback — 백엔드 effective_orderable_period 와 동일.
export const getOptionGroupNotOrderableReason = (
  language: 'ko' | 'en',
  product: Pick<Product, 'orderable_starts_at' | 'orderable_ends_at'>,
  group: Pick<OptionGroup, 'orderable_starts_at' | 'orderable_ends_at'>
): string | null => {
  const now = new Date()
  const startsAt = new Date(group.orderable_starts_at ?? product.orderable_starts_at)
  const endsAt = new Date(group.orderable_ends_at ?? product.orderable_ends_at)

  if (startsAt > now) {
    return language === 'ko'
      ? `이 옵션은 아직 판매되지 않아요 (${startsAt.toLocaleString()}부터).`
      : `This option is not yet available (starts at ${startsAt.toLocaleString()}).`
  }
  if (endsAt < now) {
    return language === 'ko' ? '이 옵션은 판매가 종료됐어요.' : 'This option is no longer available for purchase.'
  }
  return null
}

// 주문 전액 환불 가능: 남은 결제액이 있고, 완료 또는 부분환불 상태일 때.
export const canRefundOrder = (order: Pick<Order, 'current_paid_price' | 'current_status'>): boolean =>
  order.current_paid_price > 0 && (order.current_status === 'completed' || order.current_status === 'partial_refunded')

// 상품 부분 환불 가능: 해당 상품이 결제 완료(paid) 상태일 때.
export const canRefundProduct = (product: Pick<OrderProductItem, 'status'>): boolean => product.status === 'paid'

export const getTicketFieldLabels = (language: 'ko' | 'en') => ({
  title: language === 'ko' ? '참가자 정보' : 'Participant Information',
  name: language === 'ko' ? '참가자명' : 'Name',
  organization: language === 'ko' ? '소속' : 'Organization',
  email: language === 'ko' ? '이메일' : 'Email',
  phone: language === 'ko' ? '연락처' : 'Phone',
  contribution: language === 'ko' ? '후원자 한마디' : 'Supporter Message',
})
