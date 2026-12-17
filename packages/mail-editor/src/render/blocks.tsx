import { Fragment, type ReactElement } from 'react'

import { Button, Heading, Img, Link } from '@frontend/mail-editor/email'
import {
  buttonContainerStyle,
  buttonStyle,
  descriptionListStyle,
  headingStyle,
  hrStyle,
  imageContainerStyle,
  imageInlineStyle,
  listStyle,
  textStyle,
} from '@frontend/mail-editor/render/styles'
import { substituteVariables, substituteVariablesInHtml } from '@frontend/mail-editor/render/variables'
import type {
  Block,
  ButtonBlock,
  DescriptionListBlock,
  HeadingBlock,
  HrBlock,
  ImageBlock,
  OrderedListBlock,
  SampleValues,
  SpacerBlock,
  TextBlock,
  UnorderedListBlock,
} from '@frontend/mail-editor/types/schema'
import { sanitizeHtml } from '@frontend/mail-editor/utils/html'
import { validateHref } from '@frontend/mail-editor/utils/validation'

const toHtml = (html: string, sample: SampleValues): string => sanitizeHtml(substituteVariablesInHtml(html, sample))

// 입력 필드의 검사는 JSON 불러오기와 저장된 문서를 거치지 않으므로, 렌더할 때도 위험한 스킴을 뺀다.
const toHref = (href: string, sample: SampleValues): string | undefined => {
  const url = substituteVariables(href, sample)
  return validateHref(url, { required: false }).ok ? url : undefined
}

const renderTextBlock = (block: TextBlock, sample: SampleValues) => (
  <p style={textStyle(block.styles)} dangerouslySetInnerHTML={{ __html: toHtml(block.content, sample) }} />
)

const renderHeadingBlock = (block: HeadingBlock, sample: SampleValues) => (
  <Heading as={`h${block.level}`} style={headingStyle(block.styles)} dangerouslySetInnerHTML={{ __html: toHtml(block.content, sample) }} />
)

const renderImageBlock = (block: ImageBlock, sample: SampleValues) => {
  const img = (
    <Img
      src={substituteVariables(block.src, sample)}
      alt={block.alt === undefined ? undefined : substituteVariables(block.alt, sample)}
      width={block.width}
      height={block.height}
      style={imageInlineStyle(block.styles)}
    />
  )
  const wrapped = block.href ? <Link href={toHref(block.href, sample)}>{img}</Link> : img
  return <span style={imageContainerStyle(block.styles)}>{wrapped}</span>
}

const renderButtonBlock = (block: ButtonBlock, sample: SampleValues) => (
  <span style={buttonContainerStyle(block.styles)}>
    <Button href={toHref(block.href, sample)} label={toHtml(block.label, sample)} style={buttonStyle(block.styles)} />
  </span>
)

const renderHrBlock = (block: HrBlock) => <hr style={hrStyle(block.styles)} />

const renderSpacerBlock = (block: SpacerBlock) => <div style={{ height: block.height, lineHeight: 0 }} />

const renderOrderedListBlock = (block: OrderedListBlock, sample: SampleValues) => (
  <ol style={listStyle(block.styles)}>
    {block.items.map((item, i) => (
      <li key={i} dangerouslySetInnerHTML={{ __html: toHtml(item, sample) }} />
    ))}
  </ol>
)

const renderUnorderedListBlock = (block: UnorderedListBlock, sample: SampleValues) => (
  <ul style={listStyle(block.styles)}>
    {block.items.map((item, i) => (
      <li key={i} dangerouslySetInnerHTML={{ __html: toHtml(item, sample) }} />
    ))}
  </ul>
)

const renderDescriptionListBlock = (block: DescriptionListBlock, sample: SampleValues) => (
  <dl style={descriptionListStyle(block.styles)}>
    {block.items.map((item, i) => (
      <Fragment key={i}>
        <dt style={{ fontWeight: 'bold' }} dangerouslySetInnerHTML={{ __html: toHtml(item.term, sample) }} />
        <dd style={{ marginLeft: 24 }} dangerouslySetInnerHTML={{ __html: toHtml(item.description, sample) }} />
      </Fragment>
    ))}
  </dl>
)

export const renderBlock = (block: Block, sample: SampleValues): ReactElement => {
  switch (block.type) {
    case 'text':
      return renderTextBlock(block, sample)
    case 'heading':
      return renderHeadingBlock(block, sample)
    case 'image':
      return renderImageBlock(block, sample)
    case 'button':
      return renderButtonBlock(block, sample)
    case 'hr':
      return renderHrBlock(block)
    case 'spacer':
      return renderSpacerBlock(block)
    case 'orderedList':
      return renderOrderedListBlock(block, sample)
    case 'unorderedList':
      return renderUnorderedListBlock(block, sample)
    case 'descriptionList':
      return renderDescriptionListBlock(block, sample)
  }
}
