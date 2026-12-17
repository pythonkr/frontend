import { Fragment, type ReactElement } from 'react'

import { Button, Heading, Hr, Img, Link, Text } from '@frontend/mail-editor/email'
import {
  buttonContainerStyle,
  buttonStyle,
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
  SpacerBlock,
  TextBlock,
  UnorderedListBlock,
} from '@frontend/mail-editor/types/schema'
import { sanitizeHtml } from '@frontend/mail-editor/utils/html'

type Sample = Record<string, string>

const toHtml = (html: string, sample: Sample): string => sanitizeHtml(substituteVariablesInHtml(html, sample))

const renderTextBlock = (block: TextBlock, sample: Sample) => (
  <Text style={textStyle(block.styles)} dangerouslySetInnerHTML={{ __html: toHtml(block.content, sample) }} />
)

const renderHeadingBlock = (block: HeadingBlock, sample: Sample) => (
  <Heading as={`h${block.level}`} style={headingStyle(block.styles)} dangerouslySetInnerHTML={{ __html: toHtml(block.content, sample) }} />
)

const renderImageBlock = (block: ImageBlock, sample: Sample) => {
  const img = (
    <Img
      src={substituteVariables(block.src, sample)}
      alt={block.alt === undefined ? undefined : substituteVariables(block.alt, sample)}
      width={block.width}
      height={block.height}
      style={imageInlineStyle(block.styles)}
    />
  )
  const wrapped = block.href ? <Link href={substituteVariables(block.href, sample)}>{img}</Link> : img
  return <span style={imageContainerStyle(block.styles)}>{wrapped}</span>
}

const renderButtonBlock = (block: ButtonBlock, sample: Sample) => (
  <span style={buttonContainerStyle(block.styles)}>
    <Button href={substituteVariables(block.href, sample)} label={toHtml(block.label, sample)} style={buttonStyle(block.styles)} />
  </span>
)

const renderHrBlock = (block: HrBlock) => <Hr style={hrStyle(block.styles)} />

const renderSpacerBlock = (block: SpacerBlock) => <div style={{ height: block.height, lineHeight: 0 }} />

const renderOrderedListBlock = (block: OrderedListBlock, sample: Sample) => (
  <ol style={listStyle(block.styles)}>
    {block.items.map((item, i) => (
      <li key={i} dangerouslySetInnerHTML={{ __html: toHtml(item, sample) }} />
    ))}
  </ol>
)

const renderUnorderedListBlock = (block: UnorderedListBlock, sample: Sample) => (
  <ul style={listStyle(block.styles)}>
    {block.items.map((item, i) => (
      <li key={i} dangerouslySetInnerHTML={{ __html: toHtml(item, sample) }} />
    ))}
  </ul>
)

const renderDescriptionListBlock = (block: DescriptionListBlock, sample: Sample) => (
  <dl style={textStyle(block.styles)}>
    {block.items.map((item, i) => (
      <Fragment key={i}>
        <dt style={{ fontWeight: 'bold' }} dangerouslySetInnerHTML={{ __html: toHtml(item.term, sample) }} />
        <dd style={{ marginLeft: 24 }} dangerouslySetInnerHTML={{ __html: toHtml(item.description, sample) }} />
      </Fragment>
    ))}
  </dl>
)

export const renderBlock = (block: Block, sample: Sample): ReactElement => {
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
