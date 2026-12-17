import { crc32 } from 'node:zlib'

import Papa from 'papaparse'

import { now } from '#mock/db/row.ts'
import { db } from '#mock/db/store.ts'
import type { OrderRow } from '#mock/db/types.ts'
import { HttpError, notFound, validationErrors } from '#mock/http.ts'
import type { DetailedErrorSchema } from '@frontend/common/schemas/backendAPI'

import { buildOrderProduct, completePayment, createOrder, currentPaidPrice, currentStatus, firstPaidAt, optionGroupsOf, optionsOf } from './shop.ts'

const FIXED_COLUMNS = ['name', 'phone', 'email', 'organization', 'product_id', 'donation_price']

export const importTemplate = (productId: string | null): string => {
  const product = db.products.get(productId)
  if (!product) throw notFound('Product not found')
  return `\uFEFF${[...FIXED_COLUMNS, ...optionGroupsOf(product.id).map(({ name_ko }) => name_ko)].join(',')}\n`
}

const findOrCreateUser = (email: string, name: string): number => {
  const existing = db.users.all().find((user) => user.email === email)
  if (existing) return existing.id
  const id = db.users.nextId()
  db.users.insert({
    id,
    unique_id: crypto.randomUUID(),
    username: email,
    email,
    nickname_ko: name,
    nickname_en: name,
    image: null,
    is_active: true,
    is_superuser: false,
    date_joined: now(),
    last_login: null,
    dooray_api_key: null,
  })
  return id
}

const toOrderRequest = (row: Record<string, string>) => ({
  product: row.product_id,
  donation_price: Number(row.donation_price) || 0,
  options: optionGroupsOf(row.product_id).flatMap((group) => {
    const value = row[group.name_ko]
    if (!value) return []
    const option = group.is_custom_response ? undefined : optionsOf(group.id).find(({ name_ko }) => name_ko === value)
    return [{ product_option_group: group.id, product_option: option?.id ?? null, custom_response: group.is_custom_response ? value : null }]
  }),
  ticket_info: { name: row.name, phone: row.phone, email: row.email, organization: row.organization },
})

/** 모든 행을 검증한 뒤 문제가 없을 때만 저장한다. 오류 위치는 `행번호.필드`로 알린다. */
export const importOrders = (csv: string) => {
  const { data: rows } = Papa.parse<Record<string, string>>(csv.replace(/^\uFEFF/, ''), { header: true, skipEmptyLines: true })
  const errors: DetailedErrorSchema[] = []
  const pending = rows.flatMap((row, index) => {
    const missing = ['name', 'phone', 'email', 'product_id'].filter((column) => !row[column])
    if (missing.length > 0) {
      errors.push(...missing.map((column) => ({ code: 'blank', detail: '이 필드는 blank일 수 없습니다.', attr: `${index}.${column}` })))
      return []
    }
    try {
      const existingId = db.users.all().find(({ email }) => email === row.email)?.id ?? 0
      return [{ row, item: buildOrderProduct(toOrderRequest(row), existingId) }]
    } catch (error) {
      if (!(error instanceof HttpError)) throw error
      errors.push(...error.body.errors.map((item) => ({ ...item, attr: `${index}.${item.attr ?? 'non_field_errors'}` })))
      return []
    }
  })
  if (errors.length > 0) throw validationErrors(errors)

  for (const { row, item } of pending) {
    const product = db.products.get(item.product)
    const order = createOrder(findOrCreateUser(row.email, row.name), {
      name_ko: product?.name_ko ?? '',
      name_en: product?.name_en ?? '',
      products: [item],
      customer_info: { name: row.name, phone: row.phone, email: row.email, organization: row.organization || null },
    })
    completePayment(order, null)
  }
}

// ---- XLSX 내보내기 ---------------------------------------------------------

const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/** 압축하지 않는 최소한의 ZIP. xlsx 컨테이너를 만드는 데만 쓴다. */
const zip = (entries: { name: string; content: string }[]): Buffer<ArrayBuffer> => {
  const localParts: Buffer[] = []
  const centralParts: Buffer[] = []
  let offset = 0
  for (const { name, content } of entries) {
    const data = Buffer.from(content)
    const fileName = Buffer.from(name)
    const common = Buffer.alloc(26)
    common.writeUInt16LE(20, 0)
    common.writeUInt32LE(crc32(data), 10)
    common.writeUInt32LE(data.length, 14)
    common.writeUInt32LE(data.length, 18)
    common.writeUInt16LE(fileName.length, 22)
    localParts.push(Buffer.from('PK\x03\x04', 'latin1'), common, fileName, data)

    const tail = Buffer.alloc(14)
    tail.writeUInt32LE(offset, 10)
    centralParts.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), common, tail, fileName)
    offset += 30 + fileName.length + data.length
  }
  const central = Buffer.concat(centralParts)
  const end = Buffer.alloc(18)
  end.writeUInt16LE(entries.length, 4)
  end.writeUInt16LE(entries.length, 6)
  end.writeUInt32LE(central.length, 8)
  end.writeUInt32LE(offset, 12)
  return Buffer.concat([...localParts, central, Buffer.from('PK\x05\x06', 'latin1'), end])
}

export const exportOrders = (orders: OrderRow[]): Buffer<ArrayBuffer> => {
  const rows = [
    ['주문 ID', '주문명', '주문자', '이메일', '상태', '결제 금액', '결제 시각'],
    ...orders.map((order) => [
      order.id,
      order.name_ko,
      order.customer_info?.name ?? '',
      order.customer_info?.email ?? '',
      currentStatus(order),
      String(currentPaidPrice(order)),
      firstPaidAt(order) ?? '',
    ]),
  ]
  const sheetRows = rows
    .map((cells) => `<row>${cells.map((cell) => `<c t="inlineStr"><is><t>${escapeXml(cell)}</t></is></c>`).join('')}</row>`)
    .join('')
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const officeRelations = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const packageRelations = 'http://schemas.openxmlformats.org/package/2006/relationships'
  const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
  return zip([
    {
      name: '[Content_Types].xml',
      content: `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${contentType}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${contentType}.worksheet+xml"/></Types>`,
    },
    {
      name: '_rels/.rels',
      content: `${xml}<Relationships xmlns="${packageRelations}"><Relationship Id="rId1" Type="${officeRelations}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: 'xl/workbook.xml',
      content: `${xml}<workbook xmlns="${main}" xmlns:r="${officeRelations}"><sheets><sheet name="주문" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: `${xml}<Relationships xmlns="${packageRelations}"><Relationship Id="rId1" Type="${officeRelations}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    { name: 'xl/worksheets/sheet1.xml', content: `${xml}<worksheet xmlns="${main}"><sheetData>${sheetRows}</sheetData></worksheet>` },
  ])
}
