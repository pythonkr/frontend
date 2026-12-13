import { Stack } from '@mui/material'
import MDEditor, { type ICommand, commands } from '@uiw/react-md-editor'
import type { FC } from 'react'

import { BASIC_COMMANDS, LIST_COMMANDS, TEXT_EDITOR_STYLE } from './md-editor-commands'

type MDEditorProps = {
  disabled?: boolean
  name?: string
  value?: string
  defaultValue?: string
  onChange?: (value?: string) => void
  extraCommands?: ICommand[]
}

export const MarkdownEditor: FC<MDEditorProps> = ({ disabled, name, defaultValue, value, onChange, extraCommands }) => (
  <Stack direction="column" spacing={2} sx={{ width: '100%', height: '100%', maxWidth: '100%' }}>
    <MDEditor
      data-color-mode="light"
      textareaProps={{ disabled, name }}
      preview="edit"
      highlightEnable={true}
      height="none"
      minHeight={100}
      defaultValue={defaultValue}
      value={value}
      onChange={onChange}
      commands={[...BASIC_COMMANDS, commands.image, ...LIST_COMMANDS, commands.help]}
      extraCommands={extraCommands ?? []}
      style={TEXT_EDITOR_STYLE}
    />
  </Stack>
)
