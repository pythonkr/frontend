import { Box, Stack } from '@mui/material'
import type { FC, MouseEvent, ReactNode } from 'react'

import { useActions } from '@frontend/mail-editor/hooks/use-document'
import { preventLinkNavigation } from '@frontend/mail-editor/utils/events'

type SelectableKind = 'row' | 'column' | 'block'

const DATA_ATTR: Record<SelectableKind, string> = {
  row: 'data-row-id',
  column: 'data-column-id',
  block: 'data-block-id',
}

const SELECTED_OUTLINE = '2px solid #4a9eff'

type SxObject = Record<string, unknown>

type SelectableShellProps = {
  kind: SelectableKind
  id: string
  selected: boolean
  outlineOffset: string
  hoverOutline?: string
  hoverOutlineOffset?: string
  hoverReveals: readonly string[]
  sx?: SxObject
  children: ReactNode
}

export const SelectableShell: FC<SelectableShellProps> = ({
  kind,
  id,
  selected,
  outlineOffset,
  hoverOutline = SELECTED_OUTLINE,
  hoverOutlineOffset = outlineOffset,
  hoverReveals,
  sx,
  children,
}) => {
  const { setSelection } = useActions()
  const reveal: SxObject = Object.fromEntries(hoverReveals.map((c) => [`&:hover > .${c}`, { display: 'flex' }]))
  return (
    <Box
      {...{ [DATA_ATTR[kind]]: id }}
      onClick={(e: MouseEvent) => {
        e.stopPropagation()
        preventLinkNavigation(e)
        setSelection({ kind, id })
      }}
      sx={{
        position: 'relative',
        outline: selected ? SELECTED_OUTLINE : undefined,
        outlineOffset: selected ? outlineOffset : undefined,
        '&:hover': !selected ? { outline: hoverOutline, outlineOffset: hoverOutlineOffset } : undefined,
        ...reveal,
        ...sx,
      }}>
      {children}
    </Box>
  )
}

type HoverToolbarProps = {
  className: string
  sx: SxObject
  spacing?: number
  children: ReactNode
}

export const HoverToolbar: FC<HoverToolbarProps> = ({ className, sx, spacing, children }) => (
  <Stack
    direction="row"
    spacing={spacing}
    className={className}
    onClick={(e: MouseEvent) => e.stopPropagation()}
    sx={{ alignItems: 'center', display: 'none', position: 'absolute', ...sx }}>
    {children}
  </Stack>
)
