import type { OptionGroupPlaceholderMode, OrderProductItemStatus, PaymentHistoryStatus, TicketInfo } from '@frontend/shop/schemas'

type NullableString = string | null

/** 백엔드 BaseAbstractModel. 작성자는 사용자 id로 두고, 응답할 때 문자열로 바꾼다. */
export type BaseRow = { id: string; created_at: string; created_by: number | null; updated_at: string; updated_by: number | null }

export type UserRow = {
  id: number
  unique_id: string
  username: string
  email: string
  nickname_ko: NullableString
  nickname_en: NullableString
  image: NullableString
  is_active: boolean
  is_superuser: boolean
  date_joined: string
  last_login: NullableString
  dooray_api_key: NullableString
}
export type EmailAddressRow = { id: number; user: number; email: string; verified: boolean; primary: boolean }
export type SocialAccountRow = {
  id: number
  user: number
  provider: string
  uid: string
  last_login: string
  date_joined: string
  extra_data: Record<string, unknown>
}
export type SocialAppRow = {
  id: number
  provider: string
  provider_id: string
  name: string
  client_id: string
  secret: string
  key: string
  settings: Record<string, unknown>
}
export type OrganizationRow = BaseRow & { name_ko: string; name_en: NullableString }
export type McpTokenRow = BaseRow & { user: number; last_used_at: NullableString }
export type MergedObject = { id: string; target_type_app: string; target_type_resource: string; target_id: string; field_names: string[] }
export type UserMergeHistoryRow = BaseRow & { source: number; target: number; reverted_at: NullableString; merged_objects: MergedObject[] }

export type PublicFileRow = BaseRow & { name: string; mimetype: string; hash: string; size: number; content: Uint8Array<ArrayBuffer> }

export type DomainGroupRow = BaseRow & { name: string; domains: string[] }
export type SitemapRow = BaseRow & {
  domain_group: string
  parent_sitemap: NullableString
  route_code: string
  order: number
  page: NullableString
  external_link: NullableString
  name_ko: string
  name_en: NullableString
  hide: boolean
}
export type PageRow = BaseRow & {
  title_ko: string
  title_en: NullableString
  subtitle_ko: string
  subtitle_en: NullableString
  css: NullableString
  show_top_title_banner: boolean
  show_bottom_sponsor_banner: boolean
}
export type SectionRow = BaseRow & { page: string; order: number; css: NullableString; body_ko: NullableString; body_en: NullableString }

export type EventRow = BaseRow & {
  organization: string
  logo: NullableString
  name_ko: string
  name_en: NullableString
  event_start_at: NullableString
  event_end_at: NullableString
  stats_start_date: NullableString
  stats_end_date: NullableString
}
export type PresentationTypeRow = BaseRow & { event: string; name_ko: string; name_en: NullableString }
export type PresentationCategoryRow = BaseRow & { type: string; name_ko: string; name_en: NullableString }
export type PresentationRow = BaseRow & {
  type: string
  categories: string[]
  title_ko: string
  title_en: NullableString
  summary_ko: NullableString
  summary_en: NullableString
  description_ko: NullableString
  description_en: NullableString
  slideshow_url: NullableString
  public_slideshow_file: NullableString
  image: NullableString
}
export type PresentationSpeakerRow = BaseRow & {
  presentation: string
  user: number
  image: NullableString
  biography_ko: NullableString
  biography_en: NullableString
}
export type RoomRow = BaseRow & { event: string; name_ko: string; name_en: NullableString; order: number }
export type RoomScheduleRow = BaseRow & { room: string; presentation: string; start_at: string; end_at: string }
export type SponsorTierRow = BaseRow & { event: string; name_ko: string; name_en: NullableString; order: number }
export type SponsorTagRow = BaseRow & { event: string; name_ko: string; name_en: NullableString; color: NullableString }
export type SponsorRow = BaseRow & {
  event: string
  logo_ko: NullableString
  logo_en: NullableString
  name_ko: string
  name_en: NullableString
  description_ko: NullableString
  description_en: NullableString
  tiers: string[]
  tags: string[]
  fixed_at: NullableString
}

export type CategoryGroupRow = BaseRow & { name: string; priority: number }
export type CategoryRow = BaseRow & { group: string; name: string; priority: number; is_ticket: boolean; event: NullableString }
export type TagRow = BaseRow & { name_ko: string; name_en: NullableString; stock: number; max_quantity_per_user: number }
export type ProductRow = BaseRow & {
  name_ko: string
  name_en: NullableString
  description_ko: NullableString
  description_en: NullableString
  image: NullableString
  price: number
  stock: number
  max_quantity_per_user: number
  visible_starts_at: string
  visible_ends_at: string
  orderable_starts_at: string
  orderable_ends_at: string
  refundable_ends_at: NullableString
  category: string
  priority: number
  donation_allowed: boolean
  donation_min_price: number
  donation_max_price: number
  tag_set: string[]
}
export type OptionGroupRow = BaseRow & {
  product: string
  priority: number
  name_ko: string
  name_en: NullableString
  min_quantity_per_product: number
  max_quantity_per_product: number
  max_quantity_per_user: number
  visible_starts_at: NullableString
  visible_ends_at: NullableString
  orderable_starts_at: NullableString
  orderable_ends_at: NullableString
  is_custom_response: boolean
  custom_response_pattern: NullableString
  response_modifiable_ends_at: NullableString
  placeholder_mode: OptionGroupPlaceholderMode
}
export type OptionRow = BaseRow & {
  group: string
  priority: number
  name_ko: string
  name_en: NullableString
  max_quantity_per_user: number
  additional_price: number
  stock: number
}

export type CustomerInfoData = { name: string; phone: string; email: string; organization: NullableString }
export type OrderOption = { id: string; product_option_group: string; product_option: NullableString; custom_response: NullableString }
export type OrderProduct = {
  id: string
  product: string
  status: OrderProductItemStatus
  price: number
  donation_price: number
  options: OrderOption[]
  ticket_info: TicketInfo | null
  tags: string[]
  used_at: NullableString
  certificate_issued: boolean
}
export type PaymentHistoryData = { id: string; imp_id: NullableString; status: PaymentHistoryStatus; price: number; created_at: string }
/** 결제 이력이 없으면 장바구니다. is_single은 장바구니를 거치지 않는 단건 결제 준비 상태. */
export type OrderRow = BaseRow & {
  user: number
  name_ko: string
  name_en: string
  is_single: boolean
  merchant_uid: NullableString
  customer_info: CustomerInfoData | null
  products: OrderProduct[]
  payment_histories: PaymentHistoryData[]
}
export type OrderProductTagRow = BaseRow & { code: string; name: string; priority: number }

export type NotificationTemplateRow = BaseRow & {
  code: string
  title: string
  description: NullableString
  data: string
  editor_source: NullableString
  sent_from: string
}
export type SentTo = {
  id: string
  recipient: string
  dedupe_key: string
  context: Record<string, unknown>
  status: 'CREATED' | 'SENDING' | 'SENT' | 'FAILED'
  failure_reason: NullableString
}
export type NotificationHistoryRow = BaseRow & {
  template: NullableString
  template_code: string
  template_data: string
  sent_from: string
  sent_to_list: SentTo[]
}

export type GoogleOAuth2Row = BaseRow & { refresh_token: string }
export type RegistrationDeskConfigRow = BaseRow & {
  name: string
  event: string
  start_date: NullableString
  end_date: NullableString
  categories: string[]
}

export type AuditComment = { id: string; content: string; created_by: number; created_at: string; updated_at: string }
export type SpeakerPatch = Pick<PresentationSpeakerRow, 'id'> & Partial<Pick<PresentationSpeakerRow, 'biography_ko' | 'biography_en' | 'image'>>
export type PresentationPatch = Partial<
  Pick<PresentationRow, 'title_ko' | 'title_en' | 'summary_ko' | 'summary_en' | 'description_ko' | 'description_en' | 'slideshow_url' | 'image'>
>
export type UserPatch = Partial<Pick<UserRow, 'nickname_ko' | 'nickname_en' | 'image'>>
/** 수정 요청 시점의 원본과 바뀐 값만 담는다. 승인하면 changes를 실제 데이터에 반영한다. */
export type ModificationAuditRow = BaseRow & {
  status: 'requested' | 'approved' | 'rejected' | 'cancelled'
  comments: AuditComment[]
} & (
    | {
        instance_type: 'presentation'
        instance_id: string
        original: { presentation: PresentationRow; speakers: PresentationSpeakerRow[] }
        changes: { presentation: PresentationPatch; speakers: SpeakerPatch[] }
      }
    | { instance_type: 'userext'; instance_id: string; original: UserRow; changes: UserPatch }
  )
