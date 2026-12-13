import { type ICommand, commands } from '@uiw/react-md-editor'
import type { CSSProperties } from 'react'

export const TEXT_EDITOR_STYLE: CSSProperties = {
  flexGrow: 1,
  width: '100%',
  maxWidth: '100%',

  wordBreak: 'break-word',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'break-word',

  fieldSizing: 'content',
}

export const BASIC_COMMANDS: ICommand[] = [
  commands.group([commands.title1, commands.title2, commands.title3, commands.title4, commands.title5, commands.title6], {
    name: 'title',
    groupName: 'title',
    buttonProps: { 'aria-label': 'Insert title' },
  }),
  commands.bold,
  commands.italic,
  commands.strikethrough,
  commands.code,
  commands.link,
  commands.divider,
  commands.quote,
  commands.codeBlock,
  commands.table,
  commands.hr,
]

export const LIST_COMMANDS: ICommand[] = [
  commands.divider,
  commands.unorderedListCommand,
  commands.orderedListCommand,
  commands.checkedListCommand,
  commands.divider,
]
