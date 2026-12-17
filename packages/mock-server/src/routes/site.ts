import { tr } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { BaseRow, EventRow, PresentationRow } from '#mock/db/types.ts'
import { speakersOf } from '#mock/domain/audit.ts'
import { fileUrl, MEDIA_PREFIX } from '#mock/domain/files.ts'
import { type Context, json, notFound, readJson, requireUser, type Router } from '#mock/http.ts'
import type { EventSchema, FlattenedSiteMapSchema, PageSchema, SessionSchema, SponsorTierSchema } from '@frontend/common/schemas/backendAPI'

const toEvent = (event: EventRow, { lang, origin }: Context): EventSchema => ({
  id: event.id,
  name: tr(event, 'name', lang),
  logo: fileUrl(event.logo, origin),
  slogan: null,
  description: null,
  event_start_at: event.event_start_at,
  event_end_at: event.event_end_at,
})

const eventOf = (presentation: PresentationRow) => db.events.get(db.presentationTypes.get(presentation.type)?.event)

const toSession = (row: PresentationRow, ctx: Context): SessionSchema & { call_for_presentation_schedules: [] } => {
  const { lang, origin } = ctx
  const type = db.presentationTypes.get(row.type)!
  return {
    id: row.id,
    presentation_type: { id: type.id, name: tr(type, 'name', lang), event: toEvent(db.events.get(type.event)!, ctx) },
    title: tr(row, 'title', lang),
    summary: tr(row, 'summary', lang),
    description: tr(row, 'description', lang),
    slideshow_url: row.slideshow_url,
    public_slideshow_file: fileUrl(row.public_slideshow_file, origin),
    image: fileUrl(row.image, origin),
    categories: row.categories
      .flatMap((id) => db.presentationCategories.get(id) ?? [])
      .map((category) => ({ id: category.id, name: tr(category, 'name', lang) })),
    speakers: speakersOf(row.id).map((speaker) => {
      const user = db.users.get(speaker.user)
      return {
        id: speaker.id,
        nickname: user ? tr(user, 'nickname', lang) : '',
        biography: tr(speaker, 'biography', lang),
        image: fileUrl(speaker.image ?? user?.image ?? null, origin),
      }
    }),
    room_schedules: db.roomSchedules
      .all()
      .filter(({ presentation }) => presentation === row.id)
      .flatMap((schedule) => {
        const room = db.rooms.get(schedule.room)
        return room
          ? [{ id: schedule.id, room_name: tr(room, 'name', lang), room_order: room.order, start_at: schedule.start_at, end_at: schedule.end_at }]
          : []
      }),
    call_for_presentation_schedules: [],
  }
}

const timestamps = ({ created_at, created_by, updated_at, updated_by }: BaseRow) => ({ created_at, created_by, updated_at, updated_by })

const matchesEventName = (event: EventRow | undefined, name: string | null) => !name || event?.name_ko === name || event?.name_en === name

const frontendDomain = ({ query, request }: Context): string => {
  const raw =
    query.get('frontend-domain') || request.headers.get('X-Frontend-Domain') || request.headers.get('Origin') || request.headers.get('Referer')
  if (!raw) throw notFound('frontend 도메인을 결정할 수 없습니다.')
  return new URL(raw.includes('://') ? raw : `https://${raw}`).hostname
}

export const registerSiteRoutes = (router: Router) => {
  router.on('GET', `${MEDIA_PREFIX}/:id/:name`, ({ params }) => {
    const file = db.files.get(params.id)
    if (!file) throw notFound()
    return new Response(file.content, { headers: { 'Content-Type': file.mimetype } })
  })

  router.on('GET', '/v1/cms/sitemap/', (ctx): FlattenedSiteMapSchema[] => {
    const domain = frontendDomain(ctx)
    const group = db.domainGroups.all().find(({ domains }) => domains.includes(domain))
    return db.sitemaps
      .all()
      .filter(({ domain_group }) => domain_group === group?.id)
      .map((row) => ({
        id: row.id,
        ...timestamps(row),
        route_code: row.route_code,
        name: tr(row, 'name', ctx.lang),
        order: row.order,
        parent_sitemap: row.parent_sitemap,
        hide: row.hide,
        page: row.page,
        external_link: row.external_link,
      }))
  })
  router.on('GET', '/v1/cms/page/:id/', ({ params, lang }): PageSchema => {
    const page = db.pages.get(params.id)
    if (!page) throw notFound()
    return {
      id: page.id,
      ...timestamps(page),
      css: page.css ?? '',
      title: tr(page, 'title', lang),
      subtitle: tr(page, 'subtitle', lang),
      show_top_title_banner: page.show_top_title_banner,
      show_bottom_sponsor_banner: page.show_bottom_sponsor_banner,
      sections: db.sections
        .all()
        .filter((section) => section.page === page.id)
        .sort((a, b) => a.order - b.order)
        .map((section) => ({
          id: section.id,
          ...timestamps(section),
          css: section.css ?? '',
          order: section.order,
          body: tr(section, 'body', lang),
        })),
    }
  })

  router.on('GET', '/v1/event/', (ctx) => db.events.all().map((event) => toEvent(event, ctx)))
  router.on('GET', '/v1/event/sponsor/', ({ query, lang, origin }): SponsorTierSchema[] =>
    db.sponsorTiers
      .all()
      .filter(({ event }) => matchesEventName(db.events.get(event), query.get('event')))
      .sort((a, b) => a.order - b.order)
      .map((tier) => ({
        id: tier.id,
        name: tr(tier, 'name', lang),
        order: tier.order,
        sponsors: db.sponsors
          .all()
          .filter(({ tiers }) => tiers.includes(tier.id))
          .map((sponsor) => ({
            id: sponsor.id,
            name: tr(sponsor, 'name', lang),
            logo: fileUrl(tr(sponsor, 'logo', lang) || null, origin) ?? '',
            description: tr(sponsor, 'description', lang),
            tags: sponsor.tags
              .flatMap((id) => db.sponsorTags.get(id) ?? [])
              .map((tag) => ({ id: tag.id, name: tr(tag, 'name', lang), color: tag.color })),
          })),
      }))
  )
  router.on('GET', '/v1/event/presentation/', (ctx) => {
    const types = ctx.query.get('types')?.split(',')
    return db.presentations
      .all()
      .filter((row) => {
        const type = db.presentationTypes.get(row.type)
        return (
          matchesEventName(eventOf(row), ctx.query.get('event')) &&
          (!types || types.includes(type?.name_ko ?? '') || types.includes(type?.name_en ?? ''))
        )
      })
      .map((row) => toSession(row, ctx))
  })
  router.on('GET', '/v1/event/presentation/category/', ({ lang }) =>
    db.presentationCategories.all().map((category) => ({ id: category.id, name: tr(category, 'name', lang) }))
  )
  router.on('GET', '/v1/event/presentation/:id/', (ctx) => {
    const row = db.presentations.get(ctx.params.id)
    if (!row) throw notFound()
    return toSession(row, ctx)
  })

  const bookmarksPath = '/v1/events/:event/presentation-bookmarks/'
  router.on('GET', bookmarksPath, (ctx) => {
    const user = requireUser(ctx)
    const bookmarks = db.bookmarks.all().filter((row) => {
      const presentation = db.presentations.get(row.presentation)
      return row.user === user.id && presentation && eventOf(presentation)?.id === ctx.params.event
    })
    return { presentation_ids: bookmarks.map(({ presentation }) => presentation) }
  })
  router.on('POST', bookmarksPath, async (ctx) => {
    const user = requireUser(ctx)
    const { presentation_id } = await readJson<{ presentation_id: string }>(ctx)
    if (!db.presentations.get(presentation_id)) throw notFound('해당 세션 정보가 없습니다.')
    const id = `${user.id}:${presentation_id}`
    const isNew = !db.bookmarks.get(id)
    db.bookmarks.insert({ id, user: user.id, presentation: presentation_id })
    return json({ presentation_id }, isNew ? 201 : 200)
  })
  router.on('DELETE', `${bookmarksPath}:presentation/`, (ctx) => {
    db.bookmarks.remove(`${requireUser(ctx).id}:${ctx.params.presentation}`)
  })
}
