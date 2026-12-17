import { createHash } from 'node:crypto'

import { baseRow, now } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import { type Context, invalid, json, notFound, readJson, requireAdmin, type Router } from '#mock/http.ts'
import type { TimetableSavePayload, TimetableSchema } from '@frontend/common/schemas/backendAdminAPI'

const roomsOf = (eventId: string) =>
  db.rooms
    .all()
    .filter(({ event }) => event === eventId)
    .sort((a, b) => a.order - b.order)
const schedulesOf = (eventId: string) => {
  const roomIds = new Set(roomsOf(eventId).map(({ id }) => id))
  return db.roomSchedules
    .all()
    .filter(({ room }) => roomIds.has(room))
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at))
}

const toTimetable = (eventId: string): TimetableSchema => ({
  rooms: roomsOf(eventId).map(({ id, name_ko, name_en, order }) => ({ id, name_ko, name_en, order })),
  schedules: schedulesOf(eventId).map(({ id, room, presentation, start_at, end_at }) => ({ id, room_id: room, presentation, start_at, end_at })),
})
const versionOf = (eventId: string) => {
  const rows = [...roomsOf(eventId), ...schedulesOf(eventId)].map(({ id, updated_at }) => `${id}@${updated_at}`)
  return createHash('sha256').update(rows.join('|')).digest('hex').slice(0, 16)
}

const applyOperations = (eventId: string, payload: TimetableSavePayload, userId: number) => {
  const roomByRef = new Map<string, string>()
  for (const operation of payload.rooms ?? []) {
    if (operation.op === 'delete') {
      db.rooms.remove(operation.id)
      continue
    }
    const { name_ko, name_en, order } = operation
    if (operation.op === 'create') {
      const room = db.rooms.insert({ ...baseRow(userId), event: eventId, name_ko, name_en, order })
      roomByRef.set(operation.ref, room.id)
    } else {
      const room = db.rooms.get(operation.id)
      if (!room || room.event !== eventId) throw invalid('유효하지 않은 ID입니다.', 'rooms', 'not_found')
      Object.assign(room, { name_ko, name_en, order, updated_at: now(), updated_by: userId })
    }
  }

  for (const operation of payload.schedules ?? []) {
    if (operation.op === 'delete') {
      db.roomSchedules.remove(operation.id)
      continue
    }
    const { presentation, start_at, end_at } = operation
    const room = db.rooms.get(roomByRef.get(operation.room_id) ?? operation.room_id)
    if (room?.event !== eventId) throw invalid('이벤트에 속한 활성 발표장이 아닙니다.', 'schedules')
    if (Date.parse(start_at) >= Date.parse(end_at)) throw invalid('시작 시간은 종료 시간보다 전이어야 합니다.', 'schedules')
    const values = { room: room.id, presentation, start_at, end_at }
    if (operation.op === 'create') {
      db.roomSchedules.insert({ ...baseRow(userId), ...values })
    } else {
      const schedule = db.roomSchedules.get(operation.id)
      if (!schedule) throw invalid('유효하지 않은 ID입니다.', 'schedules', 'not_found')
      Object.assign(schedule, values, { updated_at: now(), updated_by: userId })
    }
  }

  for (const schedule of db.roomSchedules.all()) {
    if (!db.rooms.get(schedule.room)) throw invalid('삭제된 발표장을 참조하는 세션이 남아 있습니다.', 'schedules')
  }
  for (const room of roomsOf(eventId)) {
    const items = schedulesOf(eventId).filter((schedule) => schedule.room === room.id)
    if (items.some((item, index) => index > 0 && Date.parse(item.start_at) < Date.parse(items[index - 1].end_at))) {
      throw invalid('같은 발표장에 시간이 겹치는 세션이 있습니다.', 'schedules')
    }
  }
}

/** 백엔드의 transaction.atomic처럼, 검증에 실패하면 저장 전으로 되돌린다. */
const saveAtomically = (save: () => void) => {
  const tables = [db.rooms, db.roomSchedules] as const
  const [rooms, schedules] = tables.map((table) => table.all().map((row) => ({ ...row })))
  try {
    save()
  } catch (error) {
    tables.forEach((table) => table.clear())
    rooms.forEach((row) => db.rooms.insert(row as Parameters<typeof db.rooms.insert>[0]))
    schedules.forEach((row) => db.roomSchedules.insert(row as Parameters<typeof db.roomSchedules.insert>[0]))
    throw error
  }
}

export const registerTimetableRoutes = (router: Router) => {
  const path = '/v1/admin-api/event/presentation/timetable/:event/'
  const eventIdOf = (ctx: Context) => {
    requireAdmin(ctx)
    const event = db.events.get(ctx.params.event)
    if (!event) throw notFound()
    return event.id
  }
  const respond = (eventId: string, status = 200) => json(toTimetable(eventId), status, { ETag: `"${versionOf(eventId)}"` })

  router.on('GET', path, (ctx) => respond(eventIdOf(ctx)))
  router.on('HEAD', path, (ctx) => new Response(null, { headers: { ETag: `"${versionOf(eventIdOf(ctx))}"` } }))
  router.on('PUT', path, async (ctx) => {
    const eventId = eventIdOf(ctx)
    const ifMatch = ctx.request.headers.get('If-Match')?.replaceAll('"', '')
    if (ifMatch !== undefined && ifMatch !== versionOf(eventId)) return respond(eventId, 412)
    const payload = await readJson<TimetableSavePayload>(ctx)
    saveAtomically(() => applyOperations(eventId, payload, requireAdmin(ctx).id))
    return respond(eventId)
  })
}
