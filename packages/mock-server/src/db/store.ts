import type * as Rows from './types.ts'

type AnyRow = { id: string | number }

/** 메모리 테이블. 삭제는 행을 지운다(백엔드의 soft delete 후 목록에서 빠지는 것과 같은 결과). */
export class Table<T extends AnyRow> {
  private readonly rows = new Map<string, T>()

  all(): T[] {
    return [...this.rows.values()]
  }

  get(id: string | number | null | undefined): T | undefined {
    return id === null || id === undefined ? undefined : this.rows.get(String(id))
  }

  insert(row: T): T {
    this.rows.set(String(row.id), row)
    return row
  }

  remove(id: string | number): boolean {
    return this.rows.delete(String(id))
  }

  clear(): void {
    this.rows.clear()
  }

  nextId(): number {
    return Math.max(0, ...this.all().map(({ id }) => Number(id))) + 1
  }
}

export const db = {
  users: new Table<Rows.UserRow>(),
  emailAddresses: new Table<Rows.EmailAddressRow>(),
  socialAccounts: new Table<Rows.SocialAccountRow>(),
  socialApps: new Table<Rows.SocialAppRow>(),
  organizations: new Table<Rows.OrganizationRow>(),
  mcpTokens: new Table<Rows.McpTokenRow>(),
  userMerges: new Table<Rows.UserMergeHistoryRow>(),
  files: new Table<Rows.PublicFileRow>(),
  domainGroups: new Table<Rows.DomainGroupRow>(),
  sitemaps: new Table<Rows.SitemapRow>(),
  pages: new Table<Rows.PageRow>(),
  sections: new Table<Rows.SectionRow>(),
  events: new Table<Rows.EventRow>(),
  presentationTypes: new Table<Rows.PresentationTypeRow>(),
  presentationCategories: new Table<Rows.PresentationCategoryRow>(),
  presentations: new Table<Rows.PresentationRow>(),
  speakers: new Table<Rows.PresentationSpeakerRow>(),
  rooms: new Table<Rows.RoomRow>(),
  roomSchedules: new Table<Rows.RoomScheduleRow>(),
  sponsorTiers: new Table<Rows.SponsorTierRow>(),
  sponsorTags: new Table<Rows.SponsorTagRow>(),
  sponsors: new Table<Rows.SponsorRow>(),
  categoryGroups: new Table<Rows.CategoryGroupRow>(),
  categories: new Table<Rows.CategoryRow>(),
  tags: new Table<Rows.TagRow>(),
  products: new Table<Rows.ProductRow>(),
  optionGroups: new Table<Rows.OptionGroupRow>(),
  options: new Table<Rows.OptionRow>(),
  orders: new Table<Rows.OrderRow>(),
  orderProductTags: new Table<Rows.OrderProductTagRow>(),
  emailTemplates: new Table<Rows.NotificationTemplateRow>(),
  smsTemplates: new Table<Rows.NotificationTemplateRow>(),
  kakaoTemplates: new Table<Rows.NotificationTemplateRow>(),
  emailHistories: new Table<Rows.NotificationHistoryRow>(),
  smsHistories: new Table<Rows.NotificationHistoryRow>(),
  kakaoHistories: new Table<Rows.NotificationHistoryRow>(),
  googleOAuth2: new Table<Rows.GoogleOAuth2Row>(),
  registrationDeskConfigs: new Table<Rows.RegistrationDeskConfigRow>(),
  audits: new Table<Rows.ModificationAuditRow>(),
  /** 발표 북마크. id는 `<사용자>:<발표>` */
  bookmarks: new Table<{ id: string; user: number; presentation: string }>(),
}

export const clearDb = () => Object.values(db).forEach((table) => table.clear())
