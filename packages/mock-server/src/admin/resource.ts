import { auditFields, baseRow, now } from '#mock/db/row.ts'
import type { Table } from '#mock/db/store.ts'
import type { BaseRow } from '#mock/db/types.ts'
import adminResources from '#mock/generated/admin-resources.json' with { type: 'json' }
import { type Context, validationErrors } from '#mock/http.ts'
import type {
  AdminSchemaDefinition,
  ChoiceItem,
  ChoiceMetaSchema,
  ChoiceMetaValue,
  SelectablesResponse,
} from '@frontend/common/schemas/backendAdminAPI'
import type { DetailedErrorSchema } from '@frontend/common/schemas/backendAPI'

type Row = { id: string | number }
export type Body = Record<string, unknown>
type JsonSchemaProperty = { type?: string | string[]; readOnly?: boolean; maxLength?: number; enum?: unknown[]; format?: string }
type ResourceSchema = { json_schema: AdminSchemaDefinition; meta_schema: ChoiceMetaSchema }
type Method = 'create' | 'update' | 'delete'

export type ResourceConfig<T extends Row> = {
  table: Table<T>
  /** 백엔드 모델의 __str__ */
  label: (row: T) => string
  /** 생성할 때 요청에 없는 필드의 기본값. BaseRow 필드는 자동으로 채운다. */
  defaults?: () => Partial<T>
  /** 저장된 값과 다르게 내려줄 필드 */
  compute?: (row: T, ctx: Context) => Body
  /** 목록 응답에서 뺄 필드 */
  omitInList?: string[]
  /** 선택지(selectables)의 부가 정보 */
  meta?: (row: T, ctx: Context) => Record<string, ChoiceMetaValue>
  /** 필드 값을 그대로 비교하는 기본 필터로 처리할 수 없는 조회 조건. 값은 쉼표로 나눈 목록이다. */
  filters?: Record<string, (row: T, values: string[]) => boolean>
  /** 최신순 대신 쓸 정렬 */
  sort?: (a: T, b: T) => number
  /** 허용하는 쓰기. 기본은 모두 허용 */
  methods?: Method[]
  /** 저장 전 검증·변환. 저장할 값을 돌려준다. */
  beforeSave?: (values: Body, existing: T | undefined) => Body
  /** 중첩 데이터 저장처럼 저장 뒤에 할 일. body는 검증 전 원본 요청 */
  afterSave?: (row: T, body: Body, userId: number) => void
  beforeDelete?: (row: T) => void
}

const schemas = adminResources as unknown as Record<string, ResourceSchema>
const isBaseRow = (row: Row): row is BaseRow => 'created_at' in row
const asRecord = (row: Row) => row as unknown as Body

const isEmpty = (value: unknown) => value === null || value === undefined || value === ''
const typeNames: Record<string, (value: unknown) => boolean> = {
  string: (value) => typeof value === 'string',
  integer: Number.isInteger,
  number: (value) => typeof value === 'number',
  boolean: (value) => typeof value === 'boolean',
  array: Array.isArray,
  object: (value) => typeof value === 'object' && !Array.isArray(value),
}

export class AdminResource<T extends Row = Row> {
  readonly name: string
  readonly config: ResourceConfig<T>
  private readonly schema: ResourceSchema
  /** FK 존재 여부 검사에 쓰는 다른 리소스 조회 함수 */
  private readonly findResource: (name: string) => AdminResource | undefined

  constructor(name: string, config: ResourceConfig<T>, findResource: (name: string) => AdminResource | undefined) {
    this.name = name
    this.config = config
    this.schema = schemas[name]
    this.findResource = findResource
  }

  get jsonSchema(): AdminSchemaDefinition {
    return this.schema.json_schema
  }

  private get properties() {
    return (this.schema.json_schema.schema.properties ?? {}) as Record<string, JsonSchemaProperty>
  }

  allows(method: Method): boolean {
    return this.config.methods?.includes(method) ?? true
  }

  /** json-schema에 있는 필드를 빠짐없이 채워 상세 응답을 만든다. */
  present(row: T, ctx: Context): Body {
    const common: Body = isBaseRow(row) ? auditFields(row) : {}
    const values = { ...asRecord(row), ...common, str_repr: this.config.label(row), ...this.config.compute?.(row, ctx) }
    return Object.fromEntries(Object.keys(this.properties).map((key) => [key, (values as Body)[key] ?? null]))
  }

  presentInList(row: T, ctx: Context): Body {
    const omitted = this.config.omitInList ?? []
    return Object.fromEntries(Object.entries(this.present(row, ctx)).filter(([key]) => !omitted.includes(key)))
  }

  list({ query }: Pick<Context, 'query'>): T[] {
    const conditions = [...query.entries()].filter(([key, value]) => value !== '' && key !== 'page' && key !== 'page_size')
    const rows = this.config.table.all().filter((row) => conditions.every(([key, value]) => this.matches(row, key, value)))
    return this.config.sort ? rows.sort(this.config.sort) : rows.reverse()
  }

  private matches(row: T, key: string, value: string): boolean {
    const values = value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    const custom = this.config.filters?.[key]
    if (custom) return custom(row, values)

    const record = asRecord(row)
    const [, rangeField, bound] = /^(.+?)_(after|before)$/.exec(key) ?? []
    if (rangeField) {
      const actual = record[rangeField] ?? record[`${rangeField}_at`]
      if (typeof actual !== 'string') return false
      return bound === 'after' ? Date.parse(actual) >= Date.parse(value) : Date.parse(actual) <= Date.parse(value)
    }
    if (key === 'created_at__year') return String(record.created_at).startsWith(`${value}-`)

    // django-filter처럼 모르는 조건은 무시한다.
    const candidates = [key, `${key}_ko`, `${key}_en`].filter((field) => field in record).map((field) => record[field])
    if (candidates.length === 0) return true
    return candidates.some((actual) => {
      if (Array.isArray(actual)) return values.some((item) => actual.includes(item))
      const isFreeText = typeof actual === 'string' && !this.isReference(key) && !this.properties[key]?.enum
      if (isFreeText) return actual.toLowerCase().includes(value.toLowerCase())
      return values.includes(String(actual))
    })
  }

  private reference(field: string): AdminResource | undefined {
    const options = (this.schema.json_schema.ui_schema[field] as Body | undefined)?.['ui:options'] as
      | { choiceApp: string; choiceResource: string }
      | undefined
    return options && this.findResource(`${options.choiceApp}/${options.choiceResource}`)
  }

  private isReference(field: string): boolean {
    return this.reference(field) !== undefined
  }

  selectables(ctx: Context): SelectablesResponse {
    const { label, meta, table } = this.config
    const results = table.all().map((row): ChoiceItem => {
      const item = { const: String(row.id), title: label(row) }
      return meta ? { ...item, meta: meta(row, ctx) } : item
    })
    return { results, meta_schema: this.schema.meta_schema }
  }

  /** 쓰기 가능한 필드만 골라 DRF와 같은 형식으로 검증한다. */
  private validate(body: Body, isPartial: boolean): Body {
    const errors: DetailedErrorSchema[] = []
    const values: Body = {}
    const required = this.schema.json_schema.schema.required ?? []
    for (const [field, property] of Object.entries(this.properties)) {
      if (property.readOnly) continue
      const value = body[field]
      if (value === undefined) {
        if (!isPartial && required.includes(field)) errors.push({ code: 'required', detail: '이 필드는 필수 항목입니다.', attr: field })
        continue
      }
      const error = this.validateField(field, property, value, required.includes(field))
      if (error) errors.push({ ...error, attr: field })
      else values[field] = value
    }
    if (errors.length > 0) throw validationErrors(errors)
    return values
  }

  private validateField(field: string, property: JsonSchemaProperty, value: unknown, isRequired: boolean) {
    const types = [property.type ?? []].flat()
    if (value === null) return types.length === 0 || types.includes('null') ? null : { code: 'null', detail: '이 필드는 null일 수 없습니다.' }

    const reference = this.reference(field)
    if (reference) {
      const missing = ([value].flat() as (string | number)[]).find((id) => !reference.config.table.get(id))
      return missing === undefined ? null : { code: 'does_not_exist', detail: `유효하지 않은 pk "${missing}" - 객체가 존재하지 않습니다.` }
    }
    if (isRequired && value === '') return { code: 'blank', detail: '이 필드는 blank일 수 없습니다.' }
    if (types.length > 0 && !types.some((type) => typeNames[type]?.(value))) {
      return { code: 'invalid', detail: `올바르지 않은 값입니다(${types.join(', ')} 필요).` }
    }
    if (property.enum && !property.enum.includes(value))
      return { code: 'invalid_choice', detail: `${JSON.stringify(value)}이 유효하지 않은 선택(choice)입니다.` }
    if (property.maxLength && typeof value === 'string' && value.length > property.maxLength) {
      return { code: 'max_length', detail: `이 필드의 글자 수가 ${property.maxLength} 이하인지 확인하십시오.` }
    }
    return null
  }

  create(body: Body, userId: number): T {
    const { table, defaults, beforeSave, afterSave } = this.config
    const validated = this.validate(body, false)
    const values = beforeSave?.(validated, undefined) ?? validated
    // 정수 pk를 쓰는 리소스(사용자·이메일 등)는 기본값에 id가 들어 있다.
    const initial: Partial<T> = defaults?.() ?? {}
    const base = initial.id === undefined ? baseRow(userId) : {}
    const row = table.insert({ ...base, ...initial, ...values } as unknown as T)
    try {
      afterSave?.(row, body, userId)
    } catch (error) {
      table.remove(row.id)
      throw error
    }
    return row
  }

  update(row: T, body: Body, userId: number): T {
    const { beforeSave, afterSave } = this.config
    const validated = this.validate(body, true)
    const before = { ...row }
    Object.assign(row, beforeSave?.(validated, row) ?? validated)
    if (isBaseRow(row)) Object.assign(row, { updated_at: now(), updated_by: userId })
    try {
      afterSave?.(row, body, userId)
    } catch (error) {
      Object.assign(row, before)
      throw error
    }
    return row
  }

  delete(row: T): void {
    this.config.beforeDelete?.(row)
    this.config.table.remove(row.id)
  }
}

/** 중첩 목록 저장. 요청에 없는 기존 행은 지우고, id가 있으면 수정, 없으면 추가한다(백엔드 NestedFieldModelSerializer와 같다). */
export const saveNested = <T extends BaseRow>(
  table: Table<T>,
  existing: T[],
  items: unknown,
  fields: readonly (keyof T & string)[],
  build: () => Partial<T>,
  userId: number
) => {
  if (!Array.isArray(items)) return
  const requested = items as Body[]
  if (requested.some(({ id }) => !isEmpty(id) && !existing.some((row) => row.id === id))) {
    throw validationErrors([{ code: 'not_found', detail: '유효하지 않은 ID입니다.', attr: 'id' }])
  }
  const keptIds = new Set(requested.map(({ id }) => id))
  for (const row of existing) if (!keptIds.has(row.id)) table.remove(row.id)
  for (const item of requested) {
    const values = Object.fromEntries(fields.filter((field) => item[field] !== undefined).map((field) => [field, item[field]]))
    const row = existing.find(({ id }) => id === item.id)
    if (row) Object.assign(row, values, { updated_at: now(), updated_by: userId })
    else table.insert({ ...baseRow(userId), ...build(), ...values } as unknown as T)
  }
}
