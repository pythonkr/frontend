import { randomUUID } from 'node:crypto'

import { auditFields, fromNow, now, userLabel } from '#mock/db/row.ts'
import { db, type Table } from '#mock/db/store.ts'
import type * as Rows from '#mock/db/types.ts'
import { auditComments, auditLabel, modificationData } from '#mock/domain/audit.ts'
import { fileUrl } from '#mock/domain/files.ts'
import { CHANNELS, statusSummary, templateVariables } from '#mock/domain/notification.ts'
import {
  categoryOf,
  currentPaidPrice,
  currentStatus,
  firstPaidAt,
  firstPaidPrice,
  isPurchased,
  latestImpId,
  leftoverStock,
  optionGroupsOf,
  optionSoldCount,
  optionsOf,
  productSoldCount,
  productStatus,
  tagSoldCount,
} from '#mock/domain/shop.ts'
import { invalid } from '#mock/http.ts'

import { AdminResource, type ResourceConfig, saveNested } from './resource.ts'

const eventName = (id: string | null | undefined) => db.events.get(id)?.name_ko ?? ''
const withEvent = (id: string, name: string) => `[${eventName(id)}] ${name}`
const includesText = (texts: (string | null | undefined)[], values: string[]) =>
  values.some((value) => texts.some((text) => text?.toLowerCase().includes(value.toLowerCase())))
const isTrue = (values: string[]) => values[0]?.toLowerCase() === 'true'
const isAfter = (at: string | null, [value]: string[]) => at !== null && Date.parse(at) >= Date.parse(value)
const isBefore = (at: string | null, [value]: string[]) => at !== null && Date.parse(at) <= Date.parse(value)

const resources = new Map<string, AdminResource>()
export const findResource = (name: string) => resources.get(name)

const define = <T extends { id: string | number }>(name: string, config: ResourceConfig<T>) => {
  const resource = new AdminResource(name, config, findResource)
  resources.set(name, resource as unknown as AdminResource)
  return resource
}

// ---- 사용자 ---------------------------------------------------------------

export const userResource = define<Rows.UserRow>('user/userext', {
  table: db.users,
  label: (row) => userLabel(row.id) ?? '',
  defaults: () => ({
    id: db.users.nextId(),
    unique_id: randomUUID(),
    email: '',
    nickname_ko: null,
    nickname_en: null,
    image: null,
    is_active: true,
    is_superuser: false,
    date_joined: now(),
    last_login: null,
    dooray_api_key: null,
  }),
  compute: (row) => ({
    email_addresses: db.emailAddresses.all().filter(({ user }) => user === row.id),
    social_accounts: db.socialAccounts.all().filter(({ user }) => user === row.id),
  }),
  meta: (row) => ({ email: row.email, nickname: row.nickname_ko, is_active: row.is_active, is_superuser: row.is_superuser }),
  filters: { is_staff: (row, values) => row.is_superuser === isTrue(values) },
  methods: ['create', 'update'],
  beforeSave: (values, existing) => {
    if (values.username && db.users.all().some((row) => row.username === values.username && row !== existing)) {
      throw invalid('해당 사용자 이름은 이미 존재합니다.', 'username', 'unique')
    }
    // 이메일·소셜 계정은 별도 리소스(allauth/*)로 관리한다.
    const { email_addresses: _emails, social_accounts: _accounts, ...rest } = values
    return rest
  },
})
define<Rows.OrganizationRow>('user/organization', { table: db.organizations, label: (row) => row.name_ko, defaults: () => ({ name_en: null }) })
define<Rows.McpTokenRow>('user/mcptoken', {
  table: db.mcpTokens,
  label: (row) => `MCP Token<${db.users.get(row.user)?.username}(${row.id})>`,
  methods: ['delete'],
})
const toMergeUser = (id: number) => {
  const user = db.users.get(id)
  return user && { id, username: user.username, email: user.email, nickname: user.nickname_ko, is_active: user.is_active, str_repr: userLabel(id) }
}
export const mergeResource = define<Rows.UserMergeHistoryRow>('user/usermergehistory', {
  table: db.userMerges,
  label: (row) => `UserMerge ${row.source}→${row.target}`,
  compute: (row) => ({ source: toMergeUser(row.source), target: toMergeUser(row.target), is_self_merge: row.created_by === row.target }),
  omitInList: ['merged_objects'],
  filters: { reverted: (row, values) => (row.reverted_at !== null) === isTrue(values) },
  methods: [],
})
define<Rows.EmailAddressRow>('allauth/emailaddress', {
  table: db.emailAddresses,
  label: (row) => row.email,
  defaults: () => ({ id: db.emailAddresses.nextId(), verified: false, primary: false }),
  filters: { user_username: (row, values) => includesText([db.users.get(row.user)?.username], values) },
  afterSave: (row) => {
    if (!row.primary) return
    for (const other of db.emailAddresses.all()) if (other.user === row.user && other !== row) other.primary = false
  },
})
define<Rows.SocialAccountRow>('allauth/socialaccount', {
  table: db.socialAccounts,
  label: (row) => `${row.provider}: ${row.uid}`,
  filters: {
    user_email: (row, values) => includesText([db.users.get(row.user)?.email], values),
    user_username: (row, values) => includesText([db.users.get(row.user)?.username], values),
    provider: (row, values) => values.includes(row.provider),
  },
  methods: ['delete'],
})
define<Rows.SocialAppRow>('allauth/socialapp', {
  table: db.socialApps,
  label: (row) => row.name,
  defaults: () => ({ id: db.socialApps.nextId(), provider_id: '', secret: '', key: '', settings: {} }),
})

// ---- CMS·파일 -------------------------------------------------------------

define<Rows.DomainGroupRow>('cms/domaingroup', {
  table: db.domainGroups,
  label: (row) => `${row.name} (${row.domains.join(', ') || '없음'})`,
  meta: (row) => ({ domains: row.domains.join(', ') }),
  beforeDelete: (row) => {
    if (db.sitemaps.all().some(({ domain_group }) => domain_group === row.id)) {
      throw invalid('DomainGroup 하위에 Sitemap이 있어 삭제할 수 없습니다. 먼저 Sitemap을 정리해주세요.')
    }
  },
})
const sitemapRoute = (row: Rows.SitemapRow): string => {
  const parent = db.sitemaps.get(row.parent_sitemap)
  return parent ? `${sitemapRoute(parent)}/${row.route_code}` : row.route_code
}
define<Rows.SitemapRow>('cms/sitemap', {
  table: db.sitemaps,
  label: (row) => `${sitemapRoute(row)} (${row.name_ko})`,
  defaults: () => ({ parent_sitemap: null, route_code: '', order: 0, page: null, external_link: null, name_en: null, hide: false }),
  meta: (row) => ({ domain_group: db.domainGroups.get(row.domain_group)?.name ?? '', hide: row.hide, order: row.order }),
  sort: (a, b) => a.order - b.order,
  beforeDelete: (row) => {
    for (const child of db.sitemaps.all()) if (child.parent_sitemap === row.id) child.parent_sitemap = null
  },
})
define<Rows.PageRow>('cms/page', {
  table: db.pages,
  label: (row) => row.title_ko,
  defaults: () => ({
    title_ko: '',
    title_en: null,
    subtitle_ko: '',
    subtitle_en: null,
    css: null,
    show_top_title_banner: false,
    show_bottom_sponsor_banner: false,
  }),
  meta: (row) => ({
    subtitle: row.subtitle_ko,
    show_top_title_banner: row.show_top_title_banner,
    show_bottom_sponsor_banner: row.show_bottom_sponsor_banner,
  }),
})
export const fileResource = define<Rows.PublicFileRow>('file/publicfile', {
  table: db.files,
  label: (row) => `public/${row.name}`,
  compute: (row, { origin }) => ({ file: fileUrl(row.id, origin) }),
  meta: (row, { origin }) => ({
    preview: fileUrl(row.id, origin),
    mimetype: row.mimetype,
    size: row.size,
    created_by: userLabel(row.created_by),
    created_at: row.created_at,
  }),
  methods: ['delete'],
})

// ---- 행사 ----------------------------------------------------------------

define<Rows.EventRow>('event/event', {
  table: db.events,
  label: (row) => `${row.name_ko} by ${db.organizations.get(row.organization)?.name_ko}`,
  defaults: () => ({
    logo: null,
    name_ko: '',
    name_en: null,
    event_start_at: null,
    event_end_at: null,
    stats_start_date: null,
    stats_end_date: null,
  }),
  meta: (row) => ({ organization: db.organizations.get(row.organization)?.name_ko ?? '', started_at: row.event_start_at?.slice(0, 10) ?? null }),
})
define<Rows.PresentationTypeRow>('event/presentationtype', {
  table: db.presentationTypes,
  label: (row) => withEvent(row.event, row.name_ko),
  defaults: () => ({ name_ko: '', name_en: null }),
  meta: (row) => ({ event: eventName(row.event) }),
})
define<Rows.PresentationCategoryRow>('event/presentationcategory', {
  table: db.presentationCategories,
  label: (row) => row.name_ko,
  defaults: () => ({ name_ko: '', name_en: null }),
  meta: (row) => {
    const type = db.presentationTypes.get(row.type)
    return { type: type?.name_ko ?? '', event: eventName(type?.event) }
  },
})
const presentationLabel = (row: Rows.PresentationRow | undefined) => (row ? `[${db.presentationTypes.get(row.type)?.name_ko}] ${row.title_ko}` : '')
define<Rows.PresentationRow>('event/presentation', {
  table: db.presentations,
  label: presentationLabel,
  defaults: () => ({
    categories: [],
    title_ko: '',
    title_en: null,
    summary_ko: null,
    summary_en: null,
    description_ko: null,
    description_en: null,
    slideshow_url: null,
    public_slideshow_file: null,
    image: null,
  }),
  meta: (row) => {
    const type = db.presentationTypes.get(row.type)
    return { type: type?.name_ko ?? '', event: eventName(type?.event) }
  },
  filters: { event: (row, values) => values.includes(db.presentationTypes.get(row.type)?.event ?? '') },
})
define<Rows.PresentationSpeakerRow>('event/presentationspeaker', {
  table: db.speakers,
  label: (row) => `${presentationLabel(db.presentations.get(row.presentation))} - ${db.users.get(row.user)?.nickname_ko}`,
  defaults: () => ({ image: null, biography_ko: null, biography_en: null }),
})
define<Rows.RoomRow>('event/room', {
  table: db.rooms,
  label: (row) => withEvent(row.event, row.name_ko),
  defaults: () => ({ name_ko: '', name_en: null, order: 0 }),
  meta: (row) => ({ event: eventName(row.event), order: row.order }),
  sort: (a, b) => a.order - b.order,
})
define<Rows.RoomScheduleRow>('event/roomschedule', {
  table: db.roomSchedules,
  label: (row) =>
    `[${db.rooms.get(row.room)?.name_ko}] ${row.start_at} - ${row.end_at} (${presentationLabel(db.presentations.get(row.presentation))})`,
  filters: { event: (row, values) => values.includes(db.rooms.get(row.room)?.event ?? '') },
  sort: (a, b) => Date.parse(a.start_at) - Date.parse(b.start_at),
  beforeSave: (values, existing) => {
    const { start_at, end_at } = { ...existing, ...values } as Rows.RoomScheduleRow
    if (Date.parse(start_at) >= Date.parse(end_at)) throw invalid('시작 시간은 종료 시간보다 전이어야 합니다.', 'start_at')
    return values
  },
})
define<Rows.SponsorTierRow>('event/sponsortier', {
  table: db.sponsorTiers,
  label: (row) => `${eventName(row.event)} - ${row.name_ko}`,
  defaults: () => ({ name_ko: '', name_en: null, order: 0 }),
  meta: (row) => ({ event: eventName(row.event), order: row.order }),
  sort: (a, b) => a.order - b.order,
})
define<Rows.SponsorTagRow>('event/sponsortag', {
  table: db.sponsorTags,
  label: (row) => row.name_ko,
  defaults: () => ({ name_ko: '', name_en: null, color: null }),
  meta: (row) => ({ event: eventName(row.event) }),
})
define<Rows.SponsorRow>('event/sponsor', {
  table: db.sponsors,
  label: (row) => `${eventName(row.event)} - ${row.name_ko}`,
  defaults: () => ({ logo_ko: null, logo_en: null, name_ko: '', name_en: null, description_ko: null, description_en: null, fixed_at: null }),
  filters: {
    tier: (row, values) => row.tiers.some((id) => values.includes(id)),
    tag: (row, values) => row.tags.some((id) => values.includes(id)),
  },
})

// ---- 상점 ----------------------------------------------------------------

const toCategory = (row: Rows.CategoryRow) => ({ ...row, ...auditFields(row), str_repr: row.name })
const categoriesOf = (groupId: string) =>
  db.categories
    .all()
    .filter(({ group }) => group === groupId)
    .sort((a, b) => a.priority - b.priority)
define<Rows.CategoryRow>('shop/category', {
  table: db.categories,
  label: (row) => row.name,
  meta: (row) => ({ is_ticket: row.is_ticket, group: db.categoryGroups.get(row.group)?.name ?? '', event: eventName(row.event) || null }),
  methods: [],
})
define<Rows.CategoryGroupRow>('shop/categorygroup', {
  table: db.categoryGroups,
  label: (row) => row.name,
  defaults: () => ({ priority: 0 }),
  compute: (row) => ({ categories: categoriesOf(row.id).map(toCategory), category_count: categoriesOf(row.id).length }),
  meta: (row) => ({ priority: row.priority }),
  sort: (a, b) => a.priority - b.priority,
  beforeSave: ({ categories: _categories, ...values }) => values,
  afterSave: (row, body, userId) =>
    saveNested(
      db.categories,
      categoriesOf(row.id),
      body.categories,
      ['name', 'priority', 'is_ticket', 'event'],
      () => ({ group: row.id, priority: 0, is_ticket: false, event: null }),
      userId
    ),
  beforeDelete: (row) => {
    for (const category of categoriesOf(row.id)) db.categories.remove(category.id)
  },
})

const presentTag = (row: Rows.TagRow) => ({ leftover_stock: leftoverStock(row.stock, tagSoldCount(row.id)), sold_count: tagSoldCount(row.id) })
define<Rows.TagRow>('shop/tag', {
  table: db.tags,
  label: (row) => row.name_ko,
  defaults: () => ({ name_ko: '', name_en: null, stock: 0, max_quantity_per_user: 0 }),
  compute: presentTag,
})

const optionGroupResource = define<Rows.OptionGroupRow>('shop/optiongroup', {
  table: db.optionGroups,
  label: (row) => row.name_ko,
  defaults: () => ({
    priority: 0,
    name_ko: '',
    name_en: null,
    min_quantity_per_product: 0,
    max_quantity_per_product: 1,
    max_quantity_per_user: 0,
    visible_starts_at: null,
    visible_ends_at: null,
    orderable_starts_at: null,
    orderable_ends_at: null,
    is_custom_response: false,
    custom_response_pattern: null,
    response_modifiable_ends_at: null,
    placeholder_mode: 'hidden',
  }),
  compute: (row) => ({
    options: optionsOf(row.id).map((option) => ({
      ...option,
      ...auditFields(option),
      str_repr: option.name_ko,
      leftover_stock: leftoverStock(option.stock, optionSoldCount(option.id)),
      sold_count: optionSoldCount(option.id),
    })),
  }),
  beforeSave: ({ options: _options, ...values }, existing) => {
    const { is_custom_response, custom_response_pattern } = { ...existing, ...values } as Partial<Rows.OptionGroupRow>
    if (is_custom_response && !custom_response_pattern) {
      throw invalid('is_custom_response=True 일 때 custom_response_pattern 은 필수입니다.', 'custom_response_pattern')
    }
    return values
  },
  afterSave: (row, body, userId) =>
    saveNested(
      db.options,
      optionsOf(row.id),
      body.options,
      ['priority', 'name_ko', 'name_en', 'max_quantity_per_user', 'additional_price', 'stock'],
      () => ({ group: row.id, priority: 0, name_ko: '', name_en: null, max_quantity_per_user: 0, additional_price: 0, stock: 0 }),
      userId
    ),
  beforeDelete: (row) => {
    for (const option of optionsOf(row.id)) db.options.remove(option.id)
  },
})

const PRODUCT_STATUS_LABELS = { active: '판매 중', out_of_visible_period: '노출 기간 아님', out_of_orderable_period: '판매 기간 아님' }
define<Rows.ProductRow>('shop/product', {
  table: db.products,
  label: (row) => row.name_ko,
  defaults: () => ({
    name_ko: '',
    name_en: null,
    description_ko: null,
    description_en: null,
    image: null,
    stock: 0,
    max_quantity_per_user: 0,
    visible_starts_at: now(),
    visible_ends_at: fromNow({ days: 365 }),
    orderable_starts_at: now(),
    orderable_ends_at: fromNow({ days: 365 }),
    refundable_ends_at: null,
    priority: 0,
    donation_allowed: false,
    donation_min_price: 0,
    donation_max_price: 0,
    tag_set: [],
  }),
  compute: (row, ctx) => ({
    option_groups: optionGroupsOf(row.id).map((group) => optionGroupResource.present(group, ctx)),
    tag_set_detail: row.tag_set
      .flatMap((id) => db.tags.get(id) ?? [])
      .map((tag) => ({ ...tag, ...auditFields(tag), str_repr: tag.name_ko, ...presentTag(tag) })),
    leftover_stock: leftoverStock(row.stock, productSoldCount(row.id)),
    sold_count: productSoldCount(row.id),
    current_status: productStatus(row),
  }),
  omitInList: [
    'description_ko',
    'description_en',
    'image',
    'option_groups',
    'tag_set',
    'tag_set_detail',
    'max_quantity_per_user',
    'visible_starts_at',
    'visible_ends_at',
    'orderable_starts_at',
    'orderable_ends_at',
    'refundable_ends_at',
    'donation_allowed',
    'donation_min_price',
    'donation_max_price',
  ],
  meta: (row) => ({
    category: categoryOf(row.id)?.name ?? '',
    price: row.price,
    stock: row.stock,
    status: PRODUCT_STATUS_LABELS[productStatus(row)],
  }),
  filters: {
    id: (row, values) => values.includes(row.id),
    name: (row, values) => includesText([row.name_ko, row.name_en], values),
    category_group: (row, values) => values.includes(categoryOf(row.id)?.group ?? ''),
    tag: (row, values) => row.tag_set.some((id) => values.includes(id)),
    price_min: (row, [value]) => row.price >= Number(value),
    price_max: (row, [value]) => row.price <= Number(value),
    status: (row, values) => values.includes(productStatus(row)),
  },
  sort: (a, b) => a.priority - b.priority,
  beforeSave: (values, existing) => {
    const merged = { ...existing, ...values } as Partial<Rows.ProductRow>
    const isInverted = (startsAt?: string, endsAt?: string) => Boolean(startsAt && endsAt && Date.parse(startsAt) > Date.parse(endsAt))
    if (isInverted(merged.visible_starts_at, merged.visible_ends_at)) {
      throw invalid('노출 시작은 노출 종료 이전이어야 합니다.', 'visible_starts_at')
    }
    if (isInverted(merged.orderable_starts_at, merged.orderable_ends_at)) {
      throw invalid('판매 시작은 판매 종료 이전이어야 합니다.', 'orderable_starts_at')
    }
    if (isInverted(merged.visible_starts_at, merged.orderable_starts_at)) {
      throw invalid('판매 시작은 노출 시작 이후여야 합니다.', 'orderable_starts_at')
    }
    if (isInverted(merged.orderable_ends_at, merged.visible_ends_at)) {
      throw invalid('판매 종료는 노출 종료 이전이어야 합니다.', 'orderable_ends_at')
    }
    return values
  },
  beforeDelete: (row) => {
    for (const group of optionGroupsOf(row.id)) optionGroupResource.delete(group)
  },
})

const toSimpleUser = (id: number) => {
  const user = db.users.get(id)
  return user ? { id, username: user.username, email: user.email, unique_id: user.unique_id } : null
}
const toOrderProduct = (item: Rows.OrderProduct) => {
  const product = db.products.get(item.product)
  return {
    id: item.id,
    product: { id: item.product, name_ko: product?.name_ko ?? '', name_en: product?.name_en ?? '', price: product?.price ?? 0 },
    status: item.status,
    price: item.price,
    donation_price: item.donation_price,
    options: item.options.map((relation) => {
      const group = db.optionGroups.get(relation.product_option_group)
      const option = db.options.get(relation.product_option)
      return {
        id: relation.id,
        option_group_name_ko: group?.name_ko ?? '',
        option_group_name_en: group?.name_en ?? '',
        option_name_ko: option?.name_ko ?? null,
        option_name_en: option?.name_en ?? null,
        custom_response: relation.custom_response,
      }
    }),
    ticket_info: item.ticket_info,
    tags: item.tags.flatMap((id) => db.orderProductTags.get(id) ?? []).map(({ id, code, name }) => ({ id, code, name })),
  }
}
const orderHasCategory = (row: Rows.OrderRow, test: (category: Rows.CategoryRow) => boolean) =>
  row.products.some(({ product }) => {
    const category = categoryOf(product)
    return category !== undefined && test(category)
  })
const userNames = (user: Rows.UserRow | undefined) => [user?.nickname_ko, user?.nickname_en, user?.username]
export const orderResource = define<Rows.OrderRow>('shop/order', {
  table: db.orders,
  label: (row) => row.name_ko,
  compute: (row) => ({
    user: toSimpleUser(row.user),
    products: row.products.map(toOrderProduct),
    payment_histories: row.payment_histories.toReversed(),
    first_paid_price: firstPaidPrice(row),
    current_paid_price: currentPaidPrice(row),
    current_status: currentStatus(row),
    first_paid_at: firstPaidAt(row),
    latest_imp_id: latestImpId(row),
  }),
  omitInList: ['customer_info', 'products', 'payment_histories', 'first_paid_price'],
  filters: {
    id: (row, values) => values.includes(row.id),
    user_id: (row, values) => values.includes(String(row.user)),
    user_unique_id: (row, values) => values.includes(db.users.get(row.user)?.unique_id ?? ''),
    name: (row, values) => includesText([...userNames(db.users.get(row.user)), row.customer_info?.name], values),
    email: (row, values) => includesText([db.users.get(row.user)?.email, row.customer_info?.email], values),
    imp_id: (row, values) => includesText([latestImpId(row)], values),
    status: (row, values) => values.includes(currentStatus(row)),
    first_paid_at_after: (row, values) => isAfter(firstPaidAt(row), values),
    first_paid_at_before: (row, values) => isBefore(firstPaidAt(row), values),
    status_changed_at_after: (row, values) => isAfter(row.payment_histories.at(-1)?.created_at ?? null, values),
    status_changed_at_before: (row, values) => isBefore(row.payment_histories.at(-1)?.created_at ?? null, values),
    product_id: (row, values) => row.products.some(({ product }) => values.includes(product)),
    category_id: (row, values) => orderHasCategory(row, ({ id }) => values.includes(id)),
    category_group_id: (row, values) => orderHasCategory(row, ({ group }) => values.includes(group)),
    event_id: (row, values) => orderHasCategory(row, ({ event }) => event !== null && values.includes(event)),
    price_min: (row, [value]) => currentPaidPrice(row) >= Number(value),
    price_max: (row, [value]) => currentPaidPrice(row) <= Number(value),
  },
  sort: (a, b) => Date.parse(firstPaidAt(b) ?? b.created_at) - Date.parse(firstPaidAt(a) ?? a.created_at),
  methods: ['update'],
})
/** 결제까지 간 주문만 admin에 보인다. 장바구니는 제외한다. */
export const listOrders = (query: URLSearchParams) => orderResource.list({ query }).filter((order) => isPurchased(order) && order.products.length > 0)

type OrderItem = { order: Rows.OrderRow; item: Rows.OrderProduct }
const ORDER_ITEM_FILTERS: Record<string, (target: OrderItem, values: string[]) => boolean> = {
  id: ({ item }, values) => values.includes(item.id),
  order_id: ({ order }, values) => values.includes(order.id),
  name: ({ order, item }, values) =>
    includesText([...userNames(db.users.get(order.user)), order.customer_info?.name, item.ticket_info?.name], values),
  email: ({ order, item }, values) => includesText([db.users.get(order.user)?.email, order.customer_info?.email, item.ticket_info?.email], values),
  status: ({ item }, values) => values.includes(item.status),
  order_status: ({ order }, values) => values.includes(currentStatus(order)),
  product_id: ({ item }, values) => values.includes(item.product),
  category_id: ({ item }, values) => values.includes(db.products.get(item.product)?.category ?? ''),
  category_group_id: ({ item }, values) => values.includes(categoryOf(item.product)?.group ?? ''),
  event_id: ({ item }, values) => values.includes(categoryOf(item.product)?.event ?? ''),
  is_ticket: ({ item }, values) => categoryOf(item.product)?.is_ticket === isTrue(values),
  price_min: ({ item }, [value]) => item.price >= Number(value),
  price_max: ({ item }, [value]) => item.price <= Number(value),
}
/** 상품 단위 조회 조건(OrderProductRelationAdminFilterSet). 주문에만 있는 조건은 주문 필터를 그대로 쓴다. */
export const listOrderItems = (query: URLSearchParams): OrderItem[] => {
  const conditions = [...query.entries()].filter(([, value]) => value.trim() !== '')
  return db.orders
    .all()
    .filter(isPurchased)
    .flatMap((order) => order.products.map((item) => ({ order, item })))
    .filter((target) =>
      conditions.every(([key, value]) => {
        const values = value.split(',').map((part) => part.trim())
        const filter = ORDER_ITEM_FILTERS[key]
        return filter ? filter(target, values) : (orderResource.config.filters?.[key]?.(target.order, values) ?? true)
      })
    )
}
export const isOrderItemFilter = (key: string) => key in ORDER_ITEM_FILTERS || key in (orderResource.config.filters ?? {})

define<Rows.OrderProductTagRow>('shop/orderproductrelationtag', {
  table: db.orderProductTags,
  label: (row) => row.name,
  defaults: () => ({ priority: 0 }),
  sort: (a, b) => a.priority - b.priority,
  beforeSave: (values, existing) => {
    if (values.code && db.orderProductTags.all().some((row) => row.code === values.code && row !== existing)) {
      throw invalid('이 필드는 반드시 고유(unique)해야 합니다.', 'code', 'unique')
    }
    return values
  },
  beforeDelete: (row) => {
    for (const { item } of listOrderItems(new URLSearchParams())) item.tags = item.tags.filter((id) => id !== row.id)
  },
})

// ---- 알림 ----------------------------------------------------------------

const defineNotification = (
  resource: string,
  templates: Table<Rows.NotificationTemplateRow>,
  histories: Table<Rows.NotificationHistoryRow>,
  isTemplateEditable: boolean
) => {
  define(`notification/${resource}template`, {
    table: templates,
    label: (row) => `${row.title} (${row.code})`,
    defaults: () => ({ description: null, editor_source: null }),
    compute: (row) => ({ template_variables: templateVariables(row.data) }),
    omitInList: ['data', 'editor_source'],
    meta: (row) => ({ code: row.code, sent_from: row.sent_from, description: row.description }),
    methods: isTemplateEditable ? undefined : [],
  })
  define(`notification/${resource}history`, {
    table: histories,
    label: (row) => `${row.template_code || '직접 작성'} (${row.sent_to_list.length}명)`,
    compute: (row) => ({
      sent_to_status_summary: statusSummary(row),
      sent_to_list: row.sent_to_list.map((item) => ({
        ...item,
        ...auditFields(row),
        str_repr: `${item.recipient} (${item.status})`,
      })),
    }),
    omitInList: ['sent_to_list', 'template_data'],
    filters: { created_by__username: (row, values) => includesText([db.users.get(row.created_by)?.username], values) },
    methods: [],
  })
}
defineNotification(CHANNELS.email.resource, CHANNELS.email.templates, CHANNELS.email.histories, true)
defineNotification(CHANNELS.nhn_cloud_sms.resource, CHANNELS.nhn_cloud_sms.templates, CHANNELS.nhn_cloud_sms.histories, true)
// 카카오 알림톡 템플릿은 NHN Cloud에서 동기화해 오므로 읽기 전용이다.
defineNotification(
  CHANNELS.nhn_cloud_kakao_alimtalk.resource,
  CHANNELS.nhn_cloud_kakao_alimtalk.templates,
  CHANNELS.nhn_cloud_kakao_alimtalk.histories,
  false
)

// ---- 그 밖 ---------------------------------------------------------------

define<Rows.GoogleOAuth2Row>('external_api/googleoauth2', { table: db.googleOAuth2, label: (row) => `GoogleOAuth2 ${row.id}` })
define<Rows.RegistrationDeskConfigRow>('internal_api/registrationdeskconfig', {
  table: db.registrationDeskConfigs,
  label: (row) => `${eventName(row.event)} - ${row.name}`,
  defaults: () => ({ start_date: null, end_date: null }),
  compute: (row, { origin }) => ({ logo_url: fileUrl(db.events.get(row.event)?.logo ?? null, origin) }),
})
export const auditResource = define<Rows.ModificationAuditRow>('participant_portal_api/modificationaudit', {
  table: db.audits,
  label: auditLabel,
  compute: (row) => ({
    instance: { app: row.instance_type === 'userext' ? 'user' : 'event', model: row.instance_type, id: row.instance_id },
    modification_data: modificationData(row),
    comments: auditComments(row),
  }),
  filters: { action: (_, values) => values.includes('update'), status: (row, values) => values.includes(row.status) },
  methods: [],
})
