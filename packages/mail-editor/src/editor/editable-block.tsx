import { cloneElement, memo, useState, type CSSProperties, type FC, type ReactElement } from 'react'

import { BlockShell } from '@frontend/mail-editor/editor/block-shell'
import { InlineTextEditor } from '@frontend/mail-editor/editor/inline-text-editor'
import { useActions, useSampleValues } from '@frontend/mail-editor/hooks/use-document'
import { renderBlock } from '@frontend/mail-editor/render/blocks'
import { buttonContainerStyle, buttonStyle, headingStyle, textStyle } from '@frontend/mail-editor/render/styles'
import type { Block, ButtonBlock, HeadingBlock, SampleValues, TextBlock } from '@frontend/mail-editor/types/schema'

const withClickHandler = (element: ReactElement, onClick: () => void): ReactElement =>
  cloneElement(element as ReactElement<{ onClick?: () => void }>, { onClick })

// 내용이 비면 높이가 0이 되어 다시 클릭할 수 없으므로 한 줄 높이를 남긴다.
const renderTextLike = (block: TextBlock | HeadingBlock, sample: SampleValues): ReactElement => {
  const element = renderBlock(block, sample) as ReactElement<{ style?: CSSProperties }>
  return block.content ? element : cloneElement(element, { style: { ...element.props.style, minHeight: '1.5em' } })
}

const HEADING_LEVEL_FONT_SIZE: Record<HeadingBlock['level'], string> = {
  1: '2em',
  2: '1.5em',
  3: '1.17em',
  4: '1em',
  5: '0.83em',
  6: '0.67em',
}

const headingEditStyle = (block: HeadingBlock): CSSProperties => ({
  fontSize: HEADING_LEVEL_FONT_SIZE[block.level],
  fontWeight: 'bold',
  margin: 0,
  ...headingStyle(block.styles),
})

const EditableText: FC<{ block: TextBlock; sample: SampleValues }> = ({ block, sample }) => {
  const { updateFieldAt } = useActions()
  const [editing, setEditing] = useState(false)

  const commit = (html: string) => {
    if (html !== block.content) {
      updateFieldAt({ kind: 'block', id: block.id }, ['content'], html)
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <InlineTextEditor
        key={`edit-${block.id}`}
        initialHtml={block.content}
        onCommit={commit}
        onCancel={() => setEditing(false)}
        style={textStyle(block.styles)}
      />
    )
  }

  return withClickHandler(renderTextLike(block, sample), () => setEditing(true))
}

const EditableHeading: FC<{ block: HeadingBlock; sample: SampleValues }> = ({ block, sample }) => {
  const { updateFieldAt } = useActions()
  const [editing, setEditing] = useState(false)

  const commit = (html: string) => {
    if (html !== block.content) {
      updateFieldAt({ kind: 'block', id: block.id }, ['content'], html)
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <InlineTextEditor
        key={`edit-${block.id}`}
        initialHtml={block.content}
        onCommit={commit}
        onCancel={() => setEditing(false)}
        style={headingEditStyle(block)}
      />
    )
  }

  return withClickHandler(renderTextLike(block, sample), () => setEditing(true))
}

const EditableButton: FC<{ block: ButtonBlock; sample: SampleValues }> = ({ block, sample }) => {
  const { updateFieldAt } = useActions()
  const [editing, setEditing] = useState(false)

  const commit = (html: string) => {
    if (html !== block.label) {
      updateFieldAt({ kind: 'block', id: block.id }, ['label'], html)
    }
    setEditing(false)
  }

  if (editing) {
    return (
      <span style={buttonContainerStyle(block.styles)}>
        <InlineTextEditor
          key={`edit-${block.id}`}
          initialHtml={block.label}
          onCommit={commit}
          onCancel={() => setEditing(false)}
          style={{ ...buttonStyle(block.styles), display: 'inline-block' }}
        />
      </span>
    )
  }

  return withClickHandler(renderBlock(block, sample), () => setEditing(true))
}

const BlockContent: FC<{ block: Block }> = ({ block }) => {
  const sample = useSampleValues()
  switch (block.type) {
    case 'text':
      return <EditableText block={block} sample={sample} />
    case 'heading':
      return <EditableHeading block={block} sample={sample} />
    case 'button':
      return <EditableButton block={block} sample={sample} />
    case 'image':
    case 'hr':
    case 'spacer':
    case 'orderedList':
    case 'unorderedList':
    case 'descriptionList':
      return renderBlock(block, sample)
  }
}

type EditableBlockProps = {
  block: Block
  canDelete: boolean
  isFirst: boolean
  isLast: boolean
}

export const EditableBlock = memo<EditableBlockProps>(({ block, canDelete, isFirst, isLast }) => (
  <BlockShell blockId={block.id} canDelete={canDelete} isFirst={isFirst} isLast={isLast}>
    <BlockContent block={block} />
  </BlockShell>
))
EditableBlock.displayName = 'EditableBlock'
