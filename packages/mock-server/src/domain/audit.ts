import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import { baseRow, now, tr } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { ModificationAuditRow, PresentationPatch, PresentationRow, PresentationSpeakerRow, SpeakerPatch, UserRow } from '#mock/db/types.ts'
import { invalid, type Lang } from '#mock/http.ts'
import type {
  PresentationRetrieveSchema,
  PresentationUpdateSchema,
  UserSchema,
  UserUpdateSchema,
} from '@frontend/common/schemas/backendParticipantPortalAPI'

import { fileUrl } from './files.ts'

const PRESENTATION_FIELDS = [
  'title_ko',
  'title_en',
  'summary_ko',
  'summary_en',
  'description_ko',
  'description_en',
  'slideshow_url',
  'image',
] as const satisfies (keyof PresentationPatch)[]
const SPEAKER_FIELDS = ['biography_ko', 'biography_en', 'image'] as const satisfies (keyof SpeakerPatch)[]
const USER_FIELDS = ['nickname_ko', 'nickname_en', 'image'] as const satisfies (keyof UserRow)[]

type AuditOf<T extends ModificationAuditRow['instance_type']> = Extract<ModificationAuditRow, { instance_type: T }>

export const speakersOf = (presentationId: string) => db.speakers.all().filter(({ presentation }) => presentation === presentationId)

const findRequested = (instanceId: string) => db.audits.all().find((audit) => audit.instance_id === instanceId && audit.status === 'requested')

/** 요청한 값 중 원본과 다른 것만 남긴다. */
const pickChanges = <T extends object, K extends keyof T>(original: T, requested: Partial<T>, fields: readonly K[]): Partial<Pick<T, K>> =>
  Object.fromEntries(
    fields.filter((key) => requested[key] !== undefined && !isDeepStrictEqual(requested[key], original[key])).map((key) => [key, requested[key]])
  ) as Partial<Pick<T, K>>

const assertNoPendingAudit = (instanceId: string) => {
  if (findRequested(instanceId)) throw invalid('이미 심사 중인 수정 요청이 있습니다. 수정 요청을 철회한 후 다시 시도해주세요.')
}
const noChanges = () => invalid('변경된 데이터가 없습니다.\nNo modification data provided.')

export const requestUserChange = (user: UserRow, request: UserUpdateSchema): AuditOf<'userext'> => {
  const instance_id = String(user.id)
  assertNoPendingAudit(instance_id)
  const changes = pickChanges(user, request, USER_FIELDS)
  if (Object.keys(changes).length === 0) throw noChanges()
  const audit = {
    ...baseRow(user.id),
    status: 'requested',
    comments: [],
    instance_type: 'userext',
    instance_id,
    original: { ...user },
    changes,
  } as const
  return db.audits.insert({ ...audit, comments: [] }) as AuditOf<'userext'>
}

export const requestPresentationChange = (
  user: UserRow,
  presentation: PresentationRow,
  request: Partial<PresentationUpdateSchema>
): AuditOf<'presentation'> => {
  assertNoPendingAudit(presentation.id)
  const speakers = speakersOf(presentation.id)
  const speakerChanges = (request.speakers ?? []).flatMap((requested) => {
    const speaker = speakers.find(({ id }) => id === requested.id)
    if (!speaker || speaker.user !== user.id) {
      throw invalid(`Speaker with ID ${requested.id} not found or does not belong to this presentation.`, 'speakers')
    }
    const changes = pickChanges(speaker, requested, SPEAKER_FIELDS)
    return Object.keys(changes).length > 0 ? [{ ...speaker, ...changes }] : []
  })
  const { speakers: _speakers, ...fields } = request
  const changes = pickChanges<PresentationRow, (typeof PRESENTATION_FIELDS)[number]>(presentation, fields, PRESENTATION_FIELDS)
  if (Object.keys(changes).length === 0 && speakerChanges.length === 0) throw noChanges()
  return db.audits.insert({
    ...baseRow(user.id),
    status: 'requested',
    comments: [],
    instance_type: 'presentation',
    instance_id: presentation.id,
    original: { presentation: { ...presentation }, speakers: speakers.map((speaker) => ({ ...speaker })) },
    changes: {
      presentation: changes,
      speakers: speakerChanges.map(({ id, biography_ko, biography_en, image }) => ({ id, biography_ko, biography_en, image })),
    },
  }) as AuditOf<'presentation'>
}

export const applyPresentationChanges = ({ original, changes }: AuditOf<'presentation'>) => ({
  presentation: { ...original.presentation, ...changes.presentation },
  speakers: original.speakers.map((speaker) => ({ ...speaker, ...changes.speakers.find(({ id }) => id === speaker.id) })),
})

export const closeAudit = (
  audit: ModificationAuditRow,
  userId: number,
  status: Exclude<ModificationAuditRow['status'], 'requested'>,
  reason?: string | null
) => {
  if (audit.status !== 'requested') throw invalid('심사가 진행 중인 수정 요청만 처리할 수 있습니다.')
  const at = now()
  if (reason?.trim()) audit.comments.push({ id: randomUUID(), content: reason.trim(), created_by: userId, created_at: at, updated_at: at })
  Object.assign(audit, { status, updated_at: at, updated_by: userId })
  if (status !== 'approved') return

  if (audit.instance_type === 'userext') {
    const user = db.users.get(audit.instance_id)
    if (user) Object.assign(user, audit.changes)
    return
  }
  const presentation = db.presentations.get(audit.instance_id)
  if (presentation) Object.assign(presentation, audit.changes.presentation, { updated_at: at })
  for (const change of audit.changes.speakers) {
    const speaker = db.speakers.get(change.id)
    if (speaker) Object.assign(speaker, change, { updated_at: at })
  }
}

/** 백엔드의 modification_data처럼 `mdl:앱:모델:id`별로 바뀐 값을 담는다. */
export const modificationData = (audit: ModificationAuditRow): Record<string, unknown> => {
  if (audit.instance_type === 'userext') return { [`mdl:user:userext:${audit.instance_id}`]: audit.changes }
  return {
    [`mdl:event:presentation:${audit.instance_id}`]: audit.changes.presentation,
    ...Object.fromEntries(audit.changes.speakers.map(({ id, ...change }) => [`mdl:event:presentationspeaker:${id}`, change])),
  }
}

export const auditLabel = ({ instance_type, instance_id }: ModificationAuditRow): string => {
  if (instance_type === 'userext') {
    const user = db.users.get(instance_id)
    return user ? `[User] ${user.nickname_ko} <${user.email}>` : instance_id
  }
  const presentation = db.presentations.get(instance_id)
  return presentation ? `[${db.presentationTypes.get(presentation.type)?.name_ko}] ${presentation.title_ko}` : instance_id
}

export const auditComments = (audit: ModificationAuditRow) =>
  audit.comments.map((comment) => {
    const author = db.users.get(comment.created_by)
    return {
      ...comment,
      created_by: { id: comment.created_by, nickname: author?.nickname_ko ?? '', is_superuser: author?.is_superuser ?? false },
    }
  })

// ---- 참가자 포털 응답 ------------------------------------------------------

const auditFlags = (instanceId: string, viewer: UserRow) => {
  const audit = findRequested(instanceId)
  return {
    has_requested_modification_audit: Boolean(audit),
    requested_modification_audit_id: audit?.created_by === viewer.id ? audit.id : null,
  }
}

export const toPortalUser = (user: UserRow, viewer: UserRow, lang: Lang, origin: string): UserSchema => ({
  id: user.id,
  email: user.email,
  username: user.username,
  nickname: tr(user, 'nickname', lang),
  nickname_ko: user.nickname_ko,
  nickname_en: user.nickname_en,
  image: user.image,
  profile_image: fileUrl(user.image, origin),
  ...auditFlags(String(user.id), viewer),
})

type PresentationSnapshot = { presentation: PresentationRow; speakers: PresentationSpeakerRow[] }

/** 포털은 본인의 발표자 정보만 보여준다. */
export const toPortalPresentation = ({ presentation, speakers }: PresentationSnapshot, viewer: UserRow, lang: Lang): PresentationRetrieveSchema => ({
  id: presentation.id,
  title: tr(presentation, 'title', lang),
  title_ko: presentation.title_ko,
  title_en: presentation.title_en ?? '',
  summary: tr(presentation, 'summary', lang),
  summary_ko: presentation.summary_ko ?? '',
  summary_en: presentation.summary_en ?? '',
  description: tr(presentation, 'description', lang),
  description_ko: presentation.description_ko ?? '',
  description_en: presentation.description_en ?? '',
  slideshow_url: presentation.slideshow_url,
  image: presentation.image,
  speakers: speakers
    .filter(({ user }) => user === viewer.id)
    .map((speaker) => ({
      id: speaker.id,
      biography_ko: speaker.biography_ko ?? '',
      biography_en: speaker.biography_en ?? '',
      image: speaker.image,
      user: { id: viewer.id, email: viewer.email, nickname_ko: viewer.nickname_ko, nickname_en: viewer.nickname_en },
    })),
  ...auditFlags(presentation.id, viewer),
})

/** 심사 중인 수정 요청이 있으면 요청한 내용이 반영된 모습을 돌려준다. */
export const userWithPendingChanges = (user: UserRow): UserRow => {
  const audit = findRequested(String(user.id))
  return audit?.instance_type === 'userext' ? { ...user, ...audit.changes } : user
}
export const presentationWithPendingChanges = (presentation: PresentationRow): PresentationSnapshot => {
  const audit = findRequested(presentation.id)
  return audit?.instance_type === 'presentation' ? applyPresentationChanges(audit) : { presentation, speakers: speakersOf(presentation.id) }
}
