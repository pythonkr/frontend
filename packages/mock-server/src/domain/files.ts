import { createHash } from 'node:crypto'

import { baseRow } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { PublicFileRow } from '#mock/db/types.ts'

export const MEDIA_PREFIX = '/__mock__/media'

export const fileUrl = (id: string | null, origin: string): string | null => {
  const file = db.files.get(id)
  return file ? `${origin}${MEDIA_PREFIX}/${file.id}/${encodeURIComponent(file.name)}` : null
}

export const md5 = (content: Uint8Array) => createHash('md5').update(content).digest('hex')

/** 백엔드처럼 내용이 같은 파일이 이미 있으면 그 파일을 돌려준다. */
export const storeUpload = async (file: File, userId: number): Promise<PublicFileRow> => {
  const content = new Uint8Array(await file.arrayBuffer())
  const hash = md5(content)
  const existing = db.files.all().find((row) => row.hash === hash)
  if (existing) return existing
  const mimetype = file.type || 'application/octet-stream'
  return db.files.insert({ ...baseRow(userId), name: file.name, mimetype, hash, size: content.length, content })
}
