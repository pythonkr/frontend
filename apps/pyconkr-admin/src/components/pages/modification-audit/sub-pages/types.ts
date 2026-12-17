import type { FC } from 'react'

import type { ModificationAuditSchema } from '@frontend/common/schemas/backendAdminAPI'

export type { ModificationAuditPreviewSchema } from '@frontend/common/schemas/backendAdminAPI'

export type PresentationPreviewSchema = {
  type: string
  categories: string[]
  image_id: string | null
  title_ko: string
  title_en: string
  summary_ko: string
  summary_en: string
  description_ko: string
  description_en: string
  speakers: {
    id: string
    user: {
      id: number
      nickname_ko: string
      nickname_en: string
    }
    image_id: string | null
    biography_ko: string
    biography_en: string
  }[]
}

export type UserPreviewSchema = {
  id: number
  username: string
  email: string
  image_id: string | null
  nickname_ko: string
  nickname_en: string
}

export type SubModificationAuditPageType<T> = FC<{
  modification_audit: ModificationAuditSchema
  original: T
  modified: T
}>
