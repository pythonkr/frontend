import { DateTime } from 'luxon'

import { listOrderItems } from '#mock/admin/resources.ts'
import { db } from '#mock/db/store.ts'
import { categoryOf, firstPaidAt } from '#mock/domain/shop.ts'
import { invalid, notFound, readJson, requireAdmin, type Router } from '#mock/http.ts'
import type {
  DashboardChartDataResponse,
  DashboardChartDefinition,
  DashboardChartParam,
  SeriesChartDataPoint,
} from '@frontend/common/schemas/backendAdminAPI'

type Granularity = 'hour' | 'day' | 'week' | 'month'
type Params = {
  event_id?: string | null
  ticket_ids?: string[]
  date_range?: { date_from: string; date_to: string } | null
  granularity?: Granularity
  revenue_type?: 'gross' | 'net'
}
type Chart = Pick<DashboardChartDefinition, 'id' | 'title' | 'type' | 'unit'> & {
  options?: DashboardChartDefinition['options']
  params: 'counter' | 'sales' | 'revenue' | 'checkin'
  data: (params: Params) => { value: number } | { series: { key: string; name: string }[]; data: SeriesChartDataPoint[] }
}

const GRANULARITY_LABELS: Record<Granularity, string> = { hour: '시간', day: '일', week: '주', month: '월' }
const PERIOD_FORMATS: Record<Granularity, string> = { hour: 'yyyy-MM-dd HH:00', day: 'yyyy-MM-dd', week: 'yyyy-MM-dd', month: 'yyyy-MM' }

const ticketItems = ({ event_id, ticket_ids }: Params) =>
  listOrderItems(new URLSearchParams({ is_ticket: 'true', event_id: event_id ?? '', product_id: ticket_ids?.join(',') ?? '' }))
const soldItems = (params: Params) => ticketItems(params).filter(({ item }) => item.status === 'paid' || item.status === 'used')
const amountOf = ({ item }: ReturnType<typeof ticketItems>[number]) => item.price + item.donation_price
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0)
const ticketName = (id: string) => db.products.get(id)?.name_ko ?? id

const percentage = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0)

/** 조회 기간을 집계 단위로 나눈다. 기간이 없으면 이벤트의 통계 기간을 쓴다. */
const resolvePeriod = ({ date_range, event_id, granularity = 'day' }: Params) => {
  const event = db.events.get(event_id)
  const from = date_range?.date_from ?? event?.stats_start_date
  const to = date_range?.date_to ?? event?.stats_end_date
  if (!from || !to) throw invalid('조회 기간을 지정하거나, 통계 기간이 설정된 이벤트를 선택하세요.', 'date_range')

  const start = DateTime.fromISO(from, { zone: 'Asia/Seoul' }).startOf('day')
  const end = DateTime.fromISO(to, { zone: 'Asia/Seoul' }).startOf('day').plus({ days: 1 })
  const labelOf = (at: DateTime) => at.setZone('Asia/Seoul').startOf(granularity).toFormat(PERIOD_FORMATS[granularity])
  const labels: string[] = []
  for (let at = start.startOf(granularity); at < end; at = at.plus({ [granularity]: 1 })) labels.push(labelOf(at))
  return {
    labels,
    /** 기간 밖이면 null */
    labelFor: (iso: string | null) => {
      const at = iso ? DateTime.fromISO(iso) : null
      return at && at >= start && at < end ? labelOf(at) : null
    },
  }
}

const trendByTicket = (params: Params, items: ReturnType<typeof ticketItems>, valueOf: (item: (typeof items)[number]) => number) => {
  const { labels, labelFor } = resolvePeriod(params)
  const inPeriod = items.flatMap((target) => {
    const label = labelFor(firstPaidAt(target.order))
    return label ? [{ label, product: target.item.product, value: valueOf(target) }] : []
  })
  const productIds = [...new Set(inPeriod.map(({ product }) => product))]
  return {
    series: productIds.map((id) => ({ key: id, name: ticketName(id) })),
    data: labels.map((label) => ({
      label,
      values: Object.fromEntries(
        productIds.map((id) => [id, total(inPeriod.filter((row) => row.label === label && row.product === id).map(({ value }) => value))])
      ),
    })),
  }
}

const checkinsByLabel = (params: Params) => {
  const { labels, labelFor } = resolvePeriod({ granularity: 'hour', ...params })
  const checkins = ticketItems(params)
    .filter(({ item }) => item.status === 'used')
    .map(({ item }) => labelFor(item.used_at))
  return labels.map((label) => ({ label, count: checkins.filter((value) => value === label).length }))
}

const barByTicket = (
  params: Params,
  series: { key: string; name: string }[],
  valuesOf: (items: ReturnType<typeof ticketItems>) => Record<string, number>
) => {
  const items = ticketItems(params)
  const productIds = [...new Set(items.map(({ item }) => item.product))].sort((a, b) => ticketName(a).localeCompare(ticketName(b)))
  return {
    series,
    data: productIds.map((id) => ({ label: ticketName(id), values: valuesOf(items.filter(({ item }) => item.product === id)) })),
  }
}

const usedCount = (params: Params) => ticketItems(params).filter(({ item }) => item.status === 'used').length
const isRefunded = ({ item }: ReturnType<typeof ticketItems>[number]) => item.status === 'refunded'
const MONEY = { value_format: ',.0f' }

const CHARTS: Chart[] = [
  {
    id: 'counter-ticket-paid-total',
    title: '총 티켓 판매 완료 수',
    type: 'metric',
    unit: '건',
    params: 'counter',
    data: (p) => ({ value: soldItems(p).length }),
  },
  {
    id: 'counter-ticket-refund-total',
    title: '총 티켓 환불 수',
    type: 'metric',
    unit: '건',
    params: 'counter',
    data: (p) => ({ value: ticketItems(p).filter(isRefunded).length }),
  },
  { id: 'counter-checkin-current', title: '현재 체크인 수', type: 'metric', unit: '명', params: 'counter', data: (p) => ({ value: usedCount(p) }) },
  {
    id: 'counter-checkin-remaining',
    title: '남은 체크인 수',
    type: 'metric',
    unit: '명',
    params: 'counter',
    data: (p) => ({ value: soldItems(p).length - usedCount(p) }),
  },
  {
    id: 'counter-checkin-rate',
    title: '체크인율',
    type: 'metric',
    unit: '%',
    params: 'counter',
    data: (p) => ({ value: percentage(usedCount(p), soldItems(p).length) }),
  },
  {
    id: 'bar-ticket-paid-count',
    title: '티켓별 판매 수',
    type: 'bar',
    unit: '건',
    params: 'counter',
    data: (p) =>
      barByTicket(p, [{ key: 'count', name: '판매 수' }], (items) => ({
        count: items.filter(({ item }) => item.status === 'paid' || item.status === 'used').length,
      })),
  },
  {
    id: 'bar-ticket-revenue',
    title: '티켓별 매출액',
    type: 'bar',
    unit: '원',
    options: MONEY,
    params: 'counter',
    data: (p) =>
      barByTicket(
        p,
        [
          { key: 'gross', name: '총매출' },
          { key: 'net', name: '순매출' },
        ],
        (items) => ({ gross: total(items.map(amountOf)), net: total(items.filter((target) => !isRefunded(target)).map(amountOf)) })
      ),
  },
  { id: 'line-sales-trend', title: '판매 추이', type: 'line', unit: '건', params: 'sales', data: (p) => trendByTicket(p, soldItems(p), () => 1) },
  {
    id: 'line-revenue-trend',
    title: '매출 추이',
    type: 'line',
    unit: '원',
    options: MONEY,
    params: 'revenue',
    data: (p) => trendByTicket(p, p.revenue_type === 'net' ? soldItems(p) : ticketItems(p), amountOf),
  },
  {
    id: 'line-checkin-trend',
    title: '체크인 추이',
    type: 'line',
    unit: '명',
    params: 'checkin',
    data: (p) => ({
      series: [{ key: 'checkin', name: '체크인 수' }],
      data: checkinsByLabel(p).map(({ label, count }) => ({ label, values: { checkin: count } })),
    }),
  },
  {
    id: 'line-checkin-rate-trend',
    title: '체크인율 추이',
    type: 'line',
    unit: '%',
    params: 'checkin',
    data: (p) => {
      const sold = soldItems(p).length
      let cumulative = 0
      const data = checkinsByLabel(p).map(({ label, count }) => {
        cumulative += count
        return { label, values: { rate: percentage(cumulative, sold) } }
      })
      return { series: [{ key: 'rate', name: '체크인율' }], data }
    },
  },
]

const granularityParam = (choices: Granularity[]): DashboardChartParam => ({
  key: 'granularity',
  label: '집계 단위',
  type: 'select',
  required: false,
  default: choices[0],
  options: choices.map((value) => ({ value, label: GRANULARITY_LABELS[value] })),
})

const paramsFor = (kind: Chart['params']): DashboardChartParam[] => {
  const tickets = db.products.all().filter(({ id }) => categoryOf(id)?.is_ticket)
  const events = db.events.all().filter(({ id }) => tickets.some((ticket) => categoryOf(ticket.id)?.event === id))
  const counter: DashboardChartParam[] = [
    {
      key: 'event_id',
      label: '이벤트',
      type: 'select',
      required: false,
      default: null,
      options: events.map((event) => ({ value: event.id, label: event.name_ko, date_from: event.stats_start_date, date_to: event.stats_end_date })),
    },
    {
      key: 'ticket_ids',
      label: '티켓',
      type: 'multi_select',
      required: false,
      default: null,
      options: tickets.map((ticket) => ({ value: ticket.id, label: ticket.name_ko, event_id: categoryOf(ticket.id)?.event ?? null })),
    },
  ]
  if (kind === 'counter') return counter

  const dateRange: DashboardChartParam = { key: 'date_range', label: '조회 기간', type: 'date_range', required: false, default: null, options: null }
  if (kind === 'checkin') return [...counter, dateRange, granularityParam(['hour', 'day'])]
  const sales = [...counter, dateRange, granularityParam(['day', 'week', 'month'])]
  if (kind === 'sales') return sales
  const revenueOptions = [
    { value: 'gross', label: '총매출' },
    { value: 'net', label: '순매출' },
  ]
  return [...sales, { key: 'revenue_type', label: '매출 종류', type: 'select', required: false, default: 'gross', options: revenueOptions }]
}

export const registerDashboardRoutes = (router: Router) => {
  router.on('GET', '/v1/admin-api/dashboard/charts/', (ctx): DashboardChartDefinition[] => {
    requireAdmin(ctx)
    return CHARTS.map(({ id, title, type, unit, options = null, params }) => ({
      id,
      title,
      type,
      unit,
      options,
      endpoint: `/v1/admin-api/dashboard/charts/${id}/data/`,
      method: 'POST',
      params: paramsFor(params),
    }))
  })
  router.on('POST', '/v1/admin-api/dashboard/charts/:id/data/', async (ctx): Promise<DashboardChartDataResponse> => {
    requireAdmin(ctx)
    const chart = CHARTS.find(({ id }) => id === ctx.params.id)
    if (!chart) throw notFound(`Unknown chart: ${ctx.params.id}`)
    return { chart_id: chart.id, ...chart.data((await readJson<{ params?: Params }>(ctx)).params ?? {}) }
  })
}
