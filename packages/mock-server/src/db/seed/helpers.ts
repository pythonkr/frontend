import { DateTime } from 'luxon'

import { baseRow, seedId, toKst } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { BaseRow } from '#mock/db/types.ts'
import { md5 } from '#mock/domain/files.ts'

export const ADMIN_ID = 1
export const EVENT_2026 = seedId('event:2026')
export const EVENT_2025 = seedId('event:2025')

export const daysAgo = (days: number, hour = 14) =>
  toKst(DateTime.now().setZone('Asia/Seoul').minus({ days }).set({ hour, minute: 0, second: 0, millisecond: 0 }))
export const dateDaysAgo = (days: number) => daysAgo(days).slice(0, 10)

/** 이름으로 고정 id를 만든 BaseRow. 관리자가 만든 것으로 둔다. */
export const seedRow = (name: string, at = daysAgo(90), userId = ADMIN_ID): BaseRow => ({
  ...baseRow(userId, seedId(name)),
  created_at: at,
  updated_at: at,
})

type ImageOptions = { name: string; label: string; background: string; width?: number; height?: number; owner?: number }

/** 외부 이미지 없이 쓸 수 있도록 글자만 있는 SVG를 만들어 파일로 등록하고 id를 돌려준다. */
export const seedImage = ({ name, label, background, width = 480, height = 320, owner = ADMIN_ID }: ImageOptions): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" rx="16" fill="${background}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="${Math.round(Math.min(height / 3, (width * 1.5) / label.length))}" fill="#fff">${label}</text></svg>`
  const content = new TextEncoder().encode(svg)
  const row = {
    ...seedRow(`file:${name}`, daysAgo(90), owner),
    name: `${name}.svg`,
    mimetype: 'image/svg+xml',
    hash: md5(content),
    size: content.length,
    content,
  }
  return db.files.insert(row).id
}
