import { db } from '#mock/db/store.ts'
import type { ModificationAuditRow, PublicFileRow, UserRow } from '#mock/db/types.ts'
import {
  applyPresentationChanges,
  auditComments,
  auditLabel,
  closeAudit,
  modificationData,
  presentationWithPendingChanges,
  requestPresentationChange,
  requestUserChange,
  speakersOf,
  toPortalPresentation,
  toPortalUser,
  userWithPendingChanges,
} from '#mock/domain/audit.ts'
import { fileUrl, storeUpload } from '#mock/domain/files.ts'
import { type Context, json, notFound, readFile, readJson, requireUser, type Router } from '#mock/http.ts'
import type {
  ModificationAuditPreviewSchema,
  ModificationAuditSchema,
  PresentationUpdateSchema,
  PublicFileSchema,
  UserUpdateSchema,
} from '@frontend/common/schemas/backendParticipantPortalAPI'

import { signOutCookie } from './auth.ts'

// 프론트 타입은 modification_data를 string으로 선언하지만 백엔드는 JSON 객체를 내려준다.
const toAudit = <T extends ModificationAuditRow>(audit: T) => ({
  id: audit.id,
  str_repr: auditLabel(audit),
  status: audit.status,
  created_at: audit.created_at,
  updated_at: audit.updated_at,
  instance_type: audit.instance_type as T['instance_type'],
  instance_id: audit.instance_id,
  modification_data: modificationData(audit) as unknown as string,
  comments: auditComments(audit),
})

const toFile = (file: PublicFileRow, origin: string): PublicFileSchema & { created_at: string } => ({
  id: file.id,
  file: fileUrl(file.id, origin) ?? '',
  name: `public/${file.name}`,
  created_at: file.created_at,
})

const findMyAudit = (ctx: Context): ModificationAuditRow => {
  const audit = db.audits.get(ctx.params.id)
  if (!audit || audit.created_by !== requireUser(ctx).id) throw notFound()
  return audit
}

const isSpeaker = (presentationId: string, user: UserRow) => speakersOf(presentationId).some((speaker) => speaker.user === user.id)
const findMyPresentation = (ctx: Context) => {
  const presentation = db.presentations.get(ctx.params.id)
  if (!presentation || !isSpeaker(presentation.id, requireUser(ctx))) throw notFound()
  return presentation
}

export const registerPortalRoutes = (router: Router) => {
  router.on('GET', '/v1/participant-portal/user/me/', (ctx) => {
    const user = requireUser(ctx)
    return toPortalUser(userWithPendingChanges(user), user, ctx.lang, ctx.origin)
  })
  router.on('PATCH', '/v1/participant-portal/user/me/', async (ctx) => {
    const user = requireUser(ctx)
    const audit = requestUserChange(user, await readJson<UserUpdateSchema>(ctx))
    return toPortalUser({ ...audit.original, ...audit.changes }, user, ctx.lang, ctx.origin)
  })
  router.on('DELETE', '/v1/participant-portal/user/signout/', () => new Response(null, { status: 204, headers: { 'Set-Cookie': signOutCookie() } }))

  router.on('GET', '/v1/participant-portal/public-file/', (ctx) => {
    const user = requireUser(ctx)
    return db.files
      .all()
      .filter(({ created_by }) => created_by === user.id)
      .map((file) => toFile(file, ctx.origin))
  })
  router.on('POST', '/v1/participant-portal/public-file/upload/', async (ctx) => {
    const user = requireUser(ctx)
    return json(toFile(await storeUpload(await readFile(ctx, 'file'), user.id), ctx.origin), 201)
  })

  router.on('GET', '/v1/participant-portal/presentation/', (ctx) => {
    const user = requireUser(ctx)
    return db.presentations
      .all()
      .filter(({ id }) => isSpeaker(id, user))
      .map((presentation) => toPortalPresentation({ presentation, speakers: speakersOf(presentation.id) }, user, ctx.lang))
  })
  router.on('GET', '/v1/participant-portal/presentation/:id/', (ctx) =>
    toPortalPresentation(presentationWithPendingChanges(findMyPresentation(ctx)), requireUser(ctx), ctx.lang)
  )
  router.on('PATCH', '/v1/participant-portal/presentation/:id/', async (ctx) => {
    const user = requireUser(ctx)
    const audit = requestPresentationChange(user, findMyPresentation(ctx), await readJson<PresentationUpdateSchema>(ctx))
    return toPortalPresentation(applyPresentationChanges(audit), user, ctx.lang)
  })

  router.on('GET', '/v1/participant-portal/modification-audit/', (ctx): ModificationAuditSchema[] => {
    const user = requireUser(ctx)
    return db.audits
      .all()
      .filter(({ created_by }) => created_by === user.id)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .map(toAudit)
  })
  router.on('GET', '/v1/participant-portal/modification-audit/:id/', (ctx): ModificationAuditSchema => toAudit(findMyAudit(ctx)))
  router.on('PATCH', '/v1/participant-portal/modification-audit/:id/cancel/', async (ctx): Promise<ModificationAuditSchema> => {
    const audit = findMyAudit(ctx)
    closeAudit(audit, requireUser(ctx).id, 'cancelled', (await readJson<{ reason?: string | null }>(ctx)).reason)
    return toAudit(audit)
  })
  router.on('GET', '/v1/participant-portal/modification-audit/:id/preview/', (ctx): ModificationAuditPreviewSchema & { id: string } => {
    const audit = findMyAudit(ctx)
    const user = requireUser(ctx)
    if (audit.instance_type === 'userext') {
      const present = (row: UserRow) => toPortalUser(row, user, ctx.lang, ctx.origin)
      const { original, changes } = audit
      return { id: audit.id, modification_audit: toAudit(audit), original: present(original), modified: present({ ...original, ...changes }) }
    }
    return {
      id: audit.id,
      modification_audit: toAudit(audit),
      original: toPortalPresentation(audit.original, user, ctx.lang),
      modified: toPortalPresentation(applyPresentationChanges(audit), user, ctx.lang),
    }
  })
}
