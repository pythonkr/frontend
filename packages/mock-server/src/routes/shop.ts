import { tr } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { OrderRow } from '#mock/db/types.ts'
import {
  buildOrderProduct,
  categoryOf,
  completePayment,
  createOrder,
  currentStatus,
  findCart,
  findOrderProduct,
  firstPaidAt,
  isPurchased,
  latestImpId,
  prepareOrder,
  productStatus,
  purchasedOrders,
  refundOrder,
  refundOrderProduct,
  toOrderDto,
  toProductDto,
  validateCustomerInfo,
} from '#mock/domain/shop.ts'
import { type Context, escapeHtml, html, invalid, json, notFound, readJson, requireUser, type Router } from '#mock/http.ts'
import type {
  CartItemAppendRequest,
  CartItemAppendResponse,
  CustomerInfo,
  OneItemOrderRequest,
  OrderProductPatchRequest,
  Patron,
} from '@frontend/shop/schemas'

const findMyOrder = (ctx: Context): OrderRow => {
  const order = db.orders.get(ctx.params.order)
  if (!order || order.user !== requireUser(ctx).id || !isPurchased(order)) throw notFound()
  return order
}

const simplePage = (title: string, lines: string[]) =>
  html(`<!doctype html><html lang="ko"><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<body style="font-family:system-ui;max-width:480px;margin:48px auto"><h1>${escapeHtml(title)}</h1>${lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}</body></html>`)

const byFirstPaidAtDesc = (a: OrderRow, b: OrderRow) => Date.parse(firstPaidAt(b) ?? b.created_at) - Date.parse(firstPaidAt(a) ?? a.created_at)

export const registerShopRoutes = (router: Router) => {
  router.on('GET', '/v1/shop/products/', ({ query, lang, origin, user }) =>
    db.products
      .all()
      .filter((product) => {
        const category = categoryOf(product.id)
        const matches = (param: string, name: string | undefined) => !query.get(param) || query.get(param) === name
        return (
          productStatus(product) !== 'out_of_visible_period' &&
          matches('category', category?.name) &&
          matches('category_group', db.categoryGroups.get(category?.group)?.name)
        )
      })
      .sort((a, b) => a.priority - b.priority)
      .map((product) => toProductDto(product, lang, origin, user?.id))
  )
  router.on('GET', '/v1/shop/products/:id/', ({ params, lang, origin, user }) => {
    const product = db.products.get(params.id)
    if (!product) throw notFound()
    return toProductDto(product, lang, origin, user?.id)
  })

  router.on('GET', '/v1/shop/patron/', ({ query }): Patron[] =>
    purchasedOrders()
      .filter((order) => !query.get('year') || order.created_at.startsWith(`${query.get('year')}-`))
      .filter((order) => currentStatus(order) !== 'refunded' && order.products.some((item) => item.status !== 'refunded' && item.donation_price > 0))
      .map((order) => ({
        name: order.customer_info?.name ?? '',
        contribution_message: order.products.find(({ ticket_info }) => ticket_info?.contribution_message)?.ticket_info?.contribution_message ?? '',
      }))
  )

  router.on('GET', '/v1/shop/orders/cart/', ({ user, lang, origin }) => {
    const cart = user && findCart(user.id)
    return cart ? toOrderDto(cart, lang, origin) : {}
  })
  router.on('POST', '/v1/shop/orders/cart/products/', async (ctx) => {
    const user = requireUser(ctx)
    const request = await readJson<CartItemAppendRequest>(ctx)
    const item = buildOrderProduct(request, user.id)
    const cart = findCart(user.id) ?? createOrder(user.id)
    cart.products.push(item)
    const { product, donation_price } = item
    const response: CartItemAppendResponse = { product, options: item.options.map(({ id: _id, ...option }) => option), donation_price }
    return json(response, 201)
  })
  router.on('DELETE', '/v1/shop/orders/cart/products/:item/', (ctx) => {
    const cart = findCart(requireUser(ctx).id)
    if (!cart) throw notFound()
    const item = findOrderProduct(cart, ctx.params.item)
    cart.products = cart.products.filter(({ id }) => id !== item.id)
  })

  router.on('POST', '/v1/shop/orders/single/', async (ctx) => {
    const user = requireUser(ctx)
    const request = await readJson<OneItemOrderRequest>(ctx)
    const item = buildOrderProduct(request, user.id)
    const order = createOrder(user.id, {
      is_single: true,
      customer_info: validateCustomerInfo(request.customer_info, 'customer_info.'),
      products: [item],
    })
    prepareOrder(order)
    return json(toOrderDto(order, ctx.lang, ctx.origin), 201)
  })
  router.on('GET', '/v1/shop/orders/scancode/', ({ query }) => {
    const token = query.get('token')
    const order = db.orders.all().find(({ id, products }) => id === token || products.some((item) => item.id === token))
    if (!order) throw notFound()
    return simplePage('입장용 QR (mock)', [order.name_ko, order.customer_info?.name ?? '', `토큰: ${token}`])
  })
  router.on('GET', '/v1/shop/orders/', (ctx) => {
    const { user } = ctx
    if (!user) return []
    return purchasedOrders()
      .filter((order) => order.user === user.id)
      .sort(byFirstPaidAtDesc)
      .map((order) => toOrderDto(order, ctx.lang, ctx.origin))
  })
  router.on('POST', '/v1/shop/orders/', async (ctx) => {
    const cart = findCart(requireUser(ctx).id)
    if (!cart?.products.length) throw invalid('장바구니가 비어 있습니다.')
    cart.customer_info = validateCustomerInfo(await readJson<CustomerInfo>(ctx))
    prepareOrder(cart)
    return json(toOrderDto(cart, ctx.lang, ctx.origin), 201)
  })
  router.on('GET', '/v1/shop/orders/:order/', (ctx) => toOrderDto(findMyOrder(ctx), ctx.lang, ctx.origin))
  router.on('DELETE', '/v1/shop/orders/:order/', (ctx) => refundOrder(findMyOrder(ctx), true))
  router.on('GET', '/v1/shop/orders/:order/receipt/', (ctx) => {
    const order = findMyOrder(ctx)
    return simplePage('영수증 (mock)', [tr(order, 'name', ctx.lang), `결제 번호: ${latestImpId(order) ?? '없음'}`])
  })
  router.on('DELETE', '/v1/shop/orders/:order/products/:item/', (ctx) => refundOrderProduct(findMyOrder(ctx), ctx.params.item, true))
  router.on('PATCH', '/v1/shop/orders/:order/products/:item/', async (ctx) => {
    const item = findOrderProduct(findMyOrder(ctx), ctx.params.item)
    if (item.status !== 'paid') throw notFound()
    const { ticket_info, options = [] } = await readJson<Partial<OrderProductPatchRequest>>(ctx)
    for (const { order_product_option_relation, custom_response } of options) {
      const option = item.options.find(({ id }) => id === order_product_option_relation)
      const group = db.optionGroups.get(option?.product_option_group)
      if (!option || !group?.is_custom_response) throw invalid('수정할 수 없는 옵션입니다.', 'options')
      if (group.response_modifiable_ends_at && Date.parse(group.response_modifiable_ends_at) < Date.now()) {
        throw invalid('옵션 답변을 수정할 수 있는 기간이 지났습니다.', 'options')
      }
      option.custom_response = custom_response
    }
    if (ticket_info && item.ticket_info) {
      const { name, phone, email, organization } = validateCustomerInfo(ticket_info, 'ticket_info.')
      item.ticket_info = { name, phone, email, organization, contribution_message: ticket_info.contribution_message || null }
    }
  })
  router.on('POST', '/v1/shop/orders/:order/products/:item/certificate/', (ctx) => {
    const item = findOrderProduct(findMyOrder(ctx), ctx.params.item)
    const category = categoryOf(item.product)
    if (item.status !== 'used' || !category?.is_ticket || !category.event) throw notFound()
    item.certificate_issued = true
    return { download_url: `${ctx.origin}/v1/document/download/${item.id}/` }
  })
  router.on('GET', '/v1/document/download/:item/', ({ params }) => {
    const item = db.orders
      .all()
      .flatMap(({ products }) => products)
      .find(({ id }) => id === params.item)
    if (!item?.certificate_issued) throw notFound()
    return simplePage('참가확인서 (mock)', [item.ticket_info?.name ?? '', '실제 백엔드는 PDF를 내려줍니다.'])
  })

  // PortOne 결제 완료 웹훅. 브라우저의 가짜 결제창(iamport-stub.ts)이 대신 호출한다.
  router.on('POST', '/v1/shop/payment-histories/', async (ctx) => {
    const { imp_uid, merchant_uid, status } = await readJson<{ imp_uid: string; merchant_uid: string; status: string }>(ctx)
    const order = db.orders.all().find((row) => row.merchant_uid === merchant_uid)
    if (!order) throw notFound()
    if (status === 'paid' && !isPurchased(order)) completePayment(order, imp_uid)
    return { status: 'success', message: '' }
  })
}
