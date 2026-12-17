import { ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material'
import type { FC } from 'react'

import { BLOCK_TYPES } from '@frontend/mail-editor/editor/schemas'
import type { Block } from '@frontend/mail-editor/types/schema'

type BlockTypeMenuProps = {
  anchorEl: HTMLElement | null
  open: boolean
  onClose: () => void
  onSelect: (type: Block['type']) => void
}

export const BlockTypeMenu: FC<BlockTypeMenuProps> = ({ anchorEl, open, onClose, onSelect }) => (
  <Menu
    anchorEl={anchorEl}
    open={open}
    onClose={onClose}
    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    transformOrigin={{ vertical: 'top', horizontal: 'center' }}>
    {BLOCK_TYPES.map((opt) => (
      <MenuItem
        key={opt.type}
        onClick={() => {
          onSelect(opt.type)
          onClose()
        }}
        dense>
        <ListItemIcon sx={{ minWidth: 32 }}>{opt.icon}</ListItemIcon>
        <ListItemText>{opt.label}</ListItemText>
      </MenuItem>
    ))}
  </Menu>
)
