import { cloneElement, type FC } from 'react'

import { Body, Column, Container, Head, Html, Preview, Row, Section } from '@frontend/mail-editor/email'
import { renderBlock } from '@frontend/mail-editor/render/blocks'
import { columnPadding, columnTdStyle, rowSectionStyle } from '@frontend/mail-editor/render/styles'
import { substituteVariables } from '@frontend/mail-editor/render/variables'
import type { EmailDocument, Row as RowT } from '@frontend/mail-editor/types/schema'

type Sample = Record<string, string>

const renderRow = (row: RowT, sample: Sample) => {
  const totalWidth = row.columns.reduce((acc, c) => acc + (c.width || 1), 0)
  return (
    <Section key={row.id} style={rowSectionStyle(row.styles)}>
      <Row>
        {row.columns.map((col) => (
          <Column
            key={col.id}
            style={{
              ...columnTdStyle(col, totalWidth),
              padding: columnPadding(col),
            }}>
            {col.blocks.map((b) => cloneElement(renderBlock(b, sample), { key: b.id }))}
          </Column>
        ))}
      </Row>
    </Section>
  )
}

export const EmailDocumentRenderer: FC<{ doc: EmailDocument }> = ({ doc }) => (
  <Html lang={doc.meta.lang ?? 'ko'}>
    <Head>{doc.meta.preview ? <Preview>{substituteVariables(doc.meta.preview, doc.sampleValues)}</Preview> : null}</Head>
    <Body
      style={{
        backgroundColor: doc.styles.backgroundColor,
        fontFamily: doc.styles.fontFamily,
        margin: 0,
      }}>
      <Container
        style={{
          maxWidth: doc.styles.width ?? 600,
          backgroundColor: doc.styles.contentBackgroundColor,
          margin: '0 auto',
        }}>
        {doc.rows.map((row) => renderRow(row, doc.sampleValues))}
      </Container>
    </Body>
  </Html>
)
