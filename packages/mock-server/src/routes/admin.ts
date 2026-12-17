import type { AdminResource, Body } from '#mock/admin/resource.ts'
import {
  auditResource,
  fileResource,
  findResource,
  isOrderItemFilter,
  listOrderItems,
  listOrders,
  mergeResource,
  orderResource,
  userResource,
} from '#mock/admin/resources.ts'
import { auditFields, baseRow, tr } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type {
  ModificationAuditRow,
  NotificationHistoryRow,
  OrderProduct,
  OrderRow,
  PresentationRow,
  PresentationSpeakerRow,
  SectionRow,
  UserRow,
} from '#mock/db/types.ts'
import { applyPresentationChanges, closeAudit } from '#mock/domain/audit.ts'
import { storeUpload } from '#mock/domain/files.ts'
import { CHANNELS, renderTemplate, retryNotification, sendNotification, statusSummary, templateVariables } from '#mock/domain/notification.ts'
import { exportOrders, importOrders, importTemplate } from '#mock/domain/order-csv.ts'
import { categoryOf, currentStatus, firstPaidAt, firstPaidPrice, refundOrder, refundOrderProduct } from '#mock/domain/shop.ts'
import { applyMerge, planMerge, revertMerge } from '#mock/domain/user-merge.ts'
import openApiListPaths from '#mock/generated/openapi-list-paths.json' with { type: 'json' }
import { type Context, html, HttpError, invalid, json, notFound, readFile, readJson, requireAdmin, type Router } from '#mock/http.ts'
import type { OrderNotificationRequestSchema } from '@frontend/common/schemas/backendAdminAPI'

import { signOutCookie } from './auth.ts'

const ADMIN = '/v1/admin-api'
const DEFAULT_PAGE_SIZE = 50
const MAX_PAGE_SIZE = 200

const getRow = <T extends { id: string | number }>(resource: AdminResource<T>, id: string): T => {
  const row = resource.config.table.get(id)
  if (!row) throw notFound()
  return row
}

const paginate = (rows: unknown[], { query }: Context) => {
  const size = Math.min(Number(query.get('page_size')) || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE)
  const page = Number(query.get('page')) || 1
  const lastPage = Math.max(1, Math.ceil(rows.length / size))
  if (page < 1 || page > lastPage) throw notFound('유효하지 않은 페이지입니다.')
  return {
    count: rows.length,
    next: page < lastPage ? `?page=${page + 1}` : null,
    previous: page > 1 ? `?page=${page - 1}` : null,
    results: rows.slice((page - 1) * size, page * size),
  }
}

const registerCrudRoutes = (router: Router) => {
  const resourceOf = (ctx: Context): AdminResource => {
    requireAdmin(ctx)
    const resource = findResource(`${ctx.params.app}/${ctx.params.resource}`)
    if (!resource)
      throw new HttpError(501, 'client_error', [{ code: 'mock_not_implemented', detail: 'mock 서버가 지원하지 않는 리소스입니다.', attr: null }])
    return resource
  }
  const assertAllowed = (isAllowed: boolean, ctx: Context) => {
    if (isAllowed) return
    const detail = `메소드(Method) "${ctx.request.method}"는 허용되지 않습니다.`
    throw new HttpError(405, 'client_error', [{ code: 'method_not_allowed', detail, attr: null }])
  }
  const base = `${ADMIN}/:app/:resource`

  router.on('GET', `${base}/json-schema/`, (ctx) => resourceOf(ctx).jsonSchema)
  router.on('GET', `${base}/selectables/`, (ctx) => resourceOf(ctx).selectables(ctx))
  router.on('GET', `${base}/`, (ctx) => {
    const resource = resourceOf(ctx)
    const { results, ...page } = paginate(resource.list(ctx), ctx)
    return { ...page, results: (results as { id: string }[]).map((row) => resource.presentInList(row, ctx)) }
  })
  router.on('POST', `${base}/`, async (ctx) => {
    const resource = resourceOf(ctx)
    assertAllowed(resource.allows('create'), ctx)
    return json(resource.present(resource.create(await readJson<Body>(ctx), requireAdmin(ctx).id), ctx), 201)
  })
  router.on('GET', `${base}/:id/`, (ctx) => {
    const resource = resourceOf(ctx)
    return resource.present(getRow(resource, ctx.params.id), ctx)
  })
  router.on('PATCH', `${base}/:id/`, async (ctx) => {
    const resource = resourceOf(ctx)
    assertAllowed(resource.allows('update'), ctx)
    const row = getRow(resource, ctx.params.id)
    return resource.present(resource.update(row, await readJson<Body>(ctx), requireAdmin(ctx).id), ctx)
  })
  router.on('DELETE', `${base}/:id/`, (ctx) => {
    const resource = resourceOf(ctx)
    assertAllowed(resource.allows('delete'), ctx)
    resource.delete(getRow(resource, ctx.params.id))
  })
}

const registerUserRoutes = (router: Router) => {
  const path = `${ADMIN}/user/userext`
  router.on('GET', `${path}/me/`, (ctx) => (ctx.user ? userResource.present(ctx.user, ctx) : new Response(null, { status: 401 })))
  router.on('DELETE', `${path}/signout/`, () => new Response(null, { status: 204, headers: { 'Set-Cookie': signOutCookie() } }))
  router.on('POST', `${path}/`, async (ctx) => {
    const user = userResource.create(await readJson<Body>(ctx), requireAdmin(ctx).id)
    return json({ ...userResource.present(user, ctx), password: 'mock-password' }, 201)
  })
  router.on('DELETE', `${path}/:id/password/`, (ctx) => {
    requireAdmin(ctx)
    getRow(userResource, ctx.params.id)
    return { password: 'mock-password' }
  })
  router.on('POST', `${path}/:id/mcp-token/`, (ctx) => {
    const admin = requireAdmin(ctx)
    const user = getRow(userResource, ctx.params.id)
    if (!user.is_superuser) throw invalid('MCP 토큰은 슈퍼유저에게만 발급할 수 있습니다.')
    const token = db.mcpTokens.insert({ ...baseRow(admin.id), user: user.id, last_used_at: null })
    return json({ token: `mock.${token.id}` }, 201)
  })

  const mergePath = `${ADMIN}/user/usermergehistory`
  router.on('POST', `${mergePath}/preview/`, async (ctx) => mergeResource.present(planMerge(await readJson(ctx), requireAdmin(ctx).id), ctx))
  router.on('POST', `${mergePath}/`, async (ctx) =>
    json(mergeResource.present(applyMerge(planMerge(await readJson(ctx), requireAdmin(ctx).id)), ctx), 201)
  )
  router.on('POST', `${mergePath}/:id/revert/`, (ctx) => {
    requireAdmin(ctx)
    const history = getRow(mergeResource, ctx.params.id)
    revertMerge(history)
    return mergeResource.present(history, ctx)
  })
}

const registerCmsRoutes = (router: Router) => {
  const sectionsOf = (pageId: string) =>
    db.sections
      .all()
      .filter(({ page }) => page === pageId)
      .sort((a, b) => a.order - b.order)
  const present = (section: SectionRow) => ({
    ...section,
    ...auditFields(section),
    str_repr: `Section ${section.order} of ${db.pages.get(section.page)?.title_ko}`,
  })

  router.on('GET', `${ADMIN}/cms/page/:id/section/`, (ctx) => {
    requireAdmin(ctx)
    return sectionsOf(ctx.params.id).map(present)
  })
  router.on('PUT', `${ADMIN}/cms/page/:id/section/bulk-update/`, async (ctx) => {
    const { id: userId } = requireAdmin(ctx)
    const { sections } = await readJson<{ sections?: Partial<SectionRow>[] }>(ctx)
    const fail = (detail: string) => invalid(detail, 'sections', 'section_validation_error')
    if (!Array.isArray(sections)) throw fail('섹션 데이터는 리스트 형식이어야 합니다.')
    if (sections.length === 0) throw fail('섹션 데이터가 비어 있습니다.')

    const existing = sectionsOf(ctx.params.id)
    const unknown = sections.find(({ id }) => id && !existing.some((section) => section.id === id))
    if (unknown) throw fail(`<${unknown.id}> 섹션이 존재하지 않습니다.`)
    for (const section of existing) if (!sections.some(({ id }) => id === section.id)) db.sections.remove(section.id)
    for (const { id, order = 0, css = null, body_ko = null, body_en = null } of sections) {
      const previous = db.sections.get(id)
      db.sections.insert({ ...(previous ?? baseRow(userId)), page: ctx.params.id, order, css, body_ko, body_en })
    }
    return sectionsOf(ctx.params.id).map(present)
  })
  router.on('POST', `${ADMIN}/file/publicfile/upload/`, async (ctx) => {
    const { id } = requireAdmin(ctx)
    return json(fileResource.present(await storeUpload(await readFile(ctx, 'file'), id), ctx), 201)
  })
}

const registerAuditRoutes = (router: Router) => {
  const path = `${ADMIN}/participant_portal_api/modificationaudit/:id`
  const toPresentation = (presentation: PresentationRow, speakers: PresentationSpeakerRow[]) => ({
    type: db.presentationTypes.get(presentation.type)?.name_ko ?? '',
    categories: presentation.categories.flatMap((id) => db.presentationCategories.get(id)?.name_ko ?? []),
    image_id: presentation.image,
    title_ko: presentation.title_ko,
    title_en: presentation.title_en,
    summary_ko: presentation.summary_ko,
    summary_en: presentation.summary_en,
    description_ko: presentation.description_ko,
    description_en: presentation.description_en,
    slideshow_url: presentation.slideshow_url,
    speakers: speakers.map((speaker) => {
      const user = db.users.get(speaker.user)
      return {
        id: speaker.id,
        user: { id: speaker.user, nickname_ko: user?.nickname_ko ?? null, nickname_en: user?.nickname_en ?? null },
        image_id: speaker.image,
        biography_ko: speaker.biography_ko,
        biography_en: speaker.biography_en,
      }
    }),
  })
  const toUser = ({ id, username, image, email, nickname_ko, nickname_en }: UserRow) => ({
    id,
    username,
    image_id: image,
    email,
    nickname_ko,
    nickname_en,
  })
  const preview = (audit: ModificationAuditRow) => {
    if (audit.instance_type === 'userext') {
      return { original: toUser(audit.original), modified: toUser({ ...audit.original, ...audit.changes }) }
    }
    const modified = applyPresentationChanges(audit)
    return {
      original: toPresentation(audit.original.presentation, audit.original.speakers),
      modified: toPresentation(modified.presentation, modified.speakers),
    }
  }

  router.on('GET', `${path}/preview/`, (ctx) => {
    requireAdmin(ctx)
    const audit = getRow(auditResource, ctx.params.id)
    return { modification_audit: auditResource.present(audit, ctx), ...preview(audit) }
  })
  for (const [action, status] of [
    ['approve', 'approved'],
    ['reject', 'rejected'],
  ] as const) {
    router.on('PATCH', `${path}/${action}/`, async (ctx) => {
      const admin = requireAdmin(ctx)
      const audit = getRow(auditResource, ctx.params.id)
      // 백엔드는 승인할 때 사유를 받지 않는다.
      const { reason } = await readJson<{ reason?: string | null }>(ctx)
      closeAudit(audit, admin.id, status, status === 'rejected' ? reason : null)
      return auditResource.present(audit, ctx)
    })
  }
}

const registerShopRoutes = (router: Router) => {
  const path = `${ADMIN}/shop/order`
  router.on('GET', `${path}/`, (ctx) => {
    requireAdmin(ctx)
    const page = paginate(listOrders(ctx.query), ctx)
    return { ...page, results: (page.results as OrderRow[]).map((order) => orderResource.presentInList(order, ctx)) }
  })
  router.on('GET', `${path}/import-template/`, (ctx) => {
    requireAdmin(ctx)
    return new Response(importTemplate(ctx.query.get('product_id')), { headers: { 'Content-Type': 'text/csv; charset=utf-8' } })
  })
  router.on('POST', `${path}/import/`, async (ctx) => {
    requireAdmin(ctx)
    importOrders(await (await readFile(ctx, 'csv_file')).text())
    return new Response(null, { status: 201 })
  })
  router.on('POST', `${path}/export/`, (ctx) => {
    requireAdmin(ctx)
    const query = new URLSearchParams([...ctx.query.entries()].filter(([key]) => key !== 'include_refunded'))
    const orders = listOrders(query).filter((order) => ctx.query.get('include_refunded') === 'true' || currentStatus(order) !== 'refunded')
    return new Response(exportOrders(orders), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename=order_export_mock.xlsx',
      },
    })
  })
  router.on('PATCH', `${path}/:id/`, async (ctx) => {
    requireAdmin(ctx)
    const order = getRow(orderResource, ctx.params.id)
    const { customer_info } = await readJson<{ customer_info?: Partial<NonNullable<OrderRow['customer_info']>> | null }>(ctx)
    if (customer_info) order.customer_info = { name: '', phone: '', email: '', organization: null, ...order.customer_info, ...customer_info }
    return orderResource.present(order, ctx)
  })
  router.on('POST', `${path}/:id/refund/`, (ctx) => {
    requireAdmin(ctx)
    refundOrder(getRow(orderResource, ctx.params.id), false)
  })
  router.on('POST', `${path}/:id/products/:item/refund/`, (ctx) => {
    requireAdmin(ctx)
    refundOrderProduct(getRow(orderResource, ctx.params.id), ctx.params.item, false)
  })

  for (const action of ['assign', 'unassign'] as const) {
    router.on('POST', `${ADMIN}/shop/orderproductrelationtag/:id/${action}/`, (ctx) => {
      requireAdmin(ctx)
      const { id } = ctx.params
      if (!db.orderProductTags.get(id)) throw notFound()
      if (![...ctx.query.entries()].some(([key, value]) => isOrderItemFilter(key) && value.trim()))
        throw invalid('대상을 좁힐 조회 조건이 하나 이상 필요합니다.')
      const targets = listOrderItems(ctx.query)
      for (const { item } of targets) {
        item.tags = item.tags.filter((tagId) => tagId !== id)
        if (action === 'assign') item.tags.push(id)
      }
      return { affected: targets.length }
    })
  }
}

const registerNotificationRoutes = (router: Router) => {
  const presentHistory = (resource: string, history: NotificationHistoryRow, ctx: Context) =>
    findResource(`notification/${resource}history`)!.present(history, ctx)

  for (const { resource, templates, histories } of Object.values(CHANNELS)) {
    const templatePath = `${ADMIN}/notification/${resource}template`
    const historyPath = `${ADMIN}/notification/${resource}history`
    const historyOf = (ctx: Context): NotificationHistoryRow => {
      requireAdmin(ctx)
      const history = histories.get(ctx.params.id)
      if (!history) throw notFound()
      return history
    }

    router.on('POST', `${templatePath}/:id/render/`, async (ctx) => {
      requireAdmin(ctx)
      const template = templates.get(ctx.params.id)
      if (!template) throw notFound()
      return html(renderTemplate(template.data, (await readJson<{ context?: Body }>(ctx)).context ?? {}))
    })
    router.on('POST', `${historyPath}/`, async (ctx) => {
      const { id: userId } = requireAdmin(ctx)
      const body = await readJson<Partial<NotificationHistoryRow>>(ctx)
      const template = templates.get(body.template)
      if (body.template && !template) throw invalid('템플릿을 찾을 수 없습니다.', 'template', 'does_not_exist')
      const content = {
        template: template?.id ?? null,
        template_code: template?.code ?? '',
        template_data: template?.data ?? body.template_data ?? '',
        sent_from: template?.sent_from ?? body.sent_from ?? '',
      }
      return json(presentHistory(resource, sendNotification(histories, content, body.sent_to_list ?? [], userId), ctx), 201)
    })
    router.on('POST', `${historyPath}/:id/retry/`, (ctx) => {
      const history = historyOf(ctx)
      retryNotification(history)
      return presentHistory(resource, history, ctx)
    })
    const findSentTo = (ctx: Context) => {
      const sentTo = historyOf(ctx).sent_to_list.find(({ id }) => id === ctx.params.sentTo)
      if (!sentTo) throw notFound()
      return sentTo
    }
    router.on('POST', `${historyPath}/:id/sent-to/:sentTo/retry/`, (ctx) => {
      retryNotification(historyOf(ctx), findSentTo(ctx).id)
      return presentHistory(resource, historyOf(ctx), ctx)
    })
    router.on('GET', `${historyPath}/:id/sent-to/:sentTo/render/`, (ctx) =>
      html(renderTemplate(historyOf(ctx).template_data, findSentTo(ctx).context))
    )
  }

  const orderContext = (order: OrderRow) => ({
    order_name: order.name_ko,
    first_paid_at: firstPaidAt(order),
    first_paid_price: firstPaidPrice(order),
    customer_name: order.customer_info?.name ?? '',
    customer_phone: order.customer_info?.phone ?? '',
    customer_email: order.customer_info?.email ?? '',
    customer_organization: order.customer_info?.organization ?? '',
    성함: order.customer_info?.name ?? '',
    소속: order.customer_info?.organization ?? '',
  })
  const optionContext = (item: OrderProduct) =>
    Object.fromEntries(
      item.options.map((option) => [
        db.optionGroups.get(option.product_option_group)?.name_ko ?? '',
        option.custom_response ?? db.options.get(option.product_option)?.name_ko ?? '',
      ])
    )
  const itemContext = (order: OrderRow, item: OrderProduct, origin: string) => {
    const participant = item.ticket_info ?? order.customer_info
    const product = db.products.get(item.product)
    return {
      ...orderContext(order),
      scancode_url: `${origin}/v1/shop/orders/scancode/?token=${item.id}`,
      product_name: product ? tr(product, 'name', 'ko') : '',
      product_price: item.price,
      product_donation_price: item.donation_price,
      product_status: item.status,
      participant_name: participant?.name ?? '',
      participant_phone: participant?.phone ?? '',
      participant_email: participant?.email ?? '',
      participant_organization: participant?.organization ?? '',
      contribution_message: item.ticket_info?.contribution_message ?? '',
      성함: participant?.name ?? '',
      소속: participant?.organization ?? '',
      행사: db.events.get(categoryOf(item.product)?.event)?.name_ko ?? '',
    }
  }

  /** 주문 단위는 주문자에게, 상품 단위는 참가자에게 보낸다. */
  const buildRecipients = (target: string, ctx: Context, { channel, context_override = {} }: OrderNotificationRequestSchema) => {
    const contactOf = (contact: { email: string; phone: string } | null) => contact?.[channel === 'email' ? 'email' : 'phone']
    if (target === 'order-notifications') {
      return listOrders(ctx.query).flatMap((order) => {
        const recipient = contactOf(order.customer_info)
        if (!recipient) return []
        return [{ recipient, dedupe_key: '', context: { ...optionContext(order.products[0]), ...orderContext(order), ...context_override } }]
      })
    }
    return listOrderItems(ctx.query)
      .filter(({ item }) => item.status !== 'pending')
      .flatMap(({ order, item }) => {
        const recipient = contactOf(item.ticket_info ?? order.customer_info)
        if (!recipient) return []
        return [{ recipient, dedupe_key: item.id, context: { ...itemContext(order, item, ctx.origin), ...optionContext(item), ...context_override } }]
      })
  }

  for (const target of ['order-notifications', 'order-product-notifications']) {
    const prepare = async (ctx: Context) => {
      requireAdmin(ctx)
      const request = await readJson<OrderNotificationRequestSchema>(ctx)
      const channel = CHANNELS[request.channel]
      const template = channel?.templates.get(request.template_id)
      if (!template) throw invalid('Template not found.', 'template_id')
      const variables = templateVariables(template.data)
      const recipients = buildRecipients(target, ctx, request).map((item) => ({
        ...item,
        missing_variables: variables.filter((name) => !(name in item.context)),
      }))
      return { channel, template, variables, recipients }
    }
    const path = `${ADMIN}/shop/${target}`
    router.on('POST', `${path}/preview/`, async (ctx) => {
      const { variables, recipients } = await prepare(ctx)
      return { template_variables: variables, recipients }
    })
    router.on('POST', `${path}/render/`, async (ctx) => {
      const { template, recipients } = await prepare(ctx)
      if (recipients.length === 0) throw invalid('발송 대상이 없습니다.')
      return html(renderTemplate(template.data, recipients[0].context))
    })
    router.on('POST', `${path}/send/`, async (ctx) => {
      const { channel, template, recipients } = await prepare(ctx)
      const missing = recipients.find(({ missing_variables }) => missing_variables.length > 0)
      if (missing) throw invalid(`${missing.recipient}: 변수가 없습니다(${missing.missing_variables.join(', ')}).`, 'missing_context_variables')
      const content = { template: template.id, template_code: template.code, template_data: template.data, sent_from: template.sent_from }
      const history = sendNotification(channel.histories, content, recipients, requireAdmin(ctx).id)
      return json({ ...presentHistory(channel.resource, history, ctx), sent_to_status_summary: statusSummary(history) }, 201)
    })
  }
}

export const registerAdminRoutes = (router: Router) => {
  // 관리자 목록 화면이 조회 조건을 그릴 때 쓰는 부분만 담은 OpenAPI 스키마
  router.on('GET', '/api/schema/v1/', () => ({ paths: openApiListPaths }))
  router.on('POST', `${ADMIN}/external_api/googleoauth2/:id/access-token/`, (ctx) => {
    requireAdmin(ctx)
    if (!db.googleOAuth2.get(ctx.params.id)) throw notFound()
    const scopes = ['https://www.googleapis.com/auth/gmail.send']
    return {
      is_valid: true,
      access_token: 'mock-access-token',
      token_type: 'Bearer',
      expires_in: 3599,
      scopes,
      email: 'mock@example.com',
      audience: 'mock',
      error: null,
    }
  })

  registerUserRoutes(router)
  registerCmsRoutes(router)
  registerAuditRoutes(router)
  registerShopRoutes(router)
  registerNotificationRoutes(router)
  // 구체적인 경로가 먼저 걸리도록 공통 CRUD는 마지막에 등록한다.
  registerCrudRoutes(router)
}
