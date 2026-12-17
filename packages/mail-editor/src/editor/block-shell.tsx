import { Add, ArrowDownward, ArrowUpward, Build, Close, ContentCopy } from '@mui/icons-material'
import { Box } from '@mui/material'
import { useState, type FC, type MouseEvent, type ReactNode } from 'react'

import { TooltipIconButton } from '@frontend/mail-editor/components/tooltip-icon-button'
import { BlockTypeMenu } from '@frontend/mail-editor/editor/block-type-menu'
import { HoverToolbar, SelectableShell } from '@frontend/mail-editor/editor/selectable-shell'
import { useActions, useSelectedBlockId } from '@frontend/mail-editor/hooks/use-document'
import type { Block } from '@frontend/mail-editor/types/schema'
import { stopAnd } from '@frontend/mail-editor/utils/events'

type InsertMode = 'before' | 'after'

type InsertHandleProps = {
  position: InsertMode
  forceVisible: boolean
  onOpen: (e: MouseEvent<HTMLButtonElement>) => void
}

const InsertHandle: FC<InsertHandleProps> = ({ position, forceVisible, onOpen }) => {
  const above = position === 'before'
  return (
    <Box
      className="block-insert"
      style={forceVisible ? { display: 'flex' } : undefined}
      onClick={(e) => e.stopPropagation()}
      sx={{
        display: 'none',
        position: 'absolute',
        [above ? 'top' : 'bottom']: 0,
        left: '50%',
        transform: `translate(-50%, ${above ? '-50%' : '50%'})`,
        zIndex: 15,
      }}>
      <TooltipIconButton title={above ? '위에 블록 추가' : '아래에 블록 추가'} icon={Add} variant="outlined" onClick={onOpen} />
    </Box>
  )
}

type BlockShellProps = {
  blockId: string
  canDelete: boolean
  isFirst: boolean
  isLast: boolean
  children: ReactNode
}

export const BlockShell: FC<BlockShellProps> = ({ blockId, canDelete, isFirst, isLast, children }) => {
  const { moveBlock, duplicateBlock, removeBlock, insertBlockBefore, insertBlockAfter, setSelection } = useActions()
  const selectedId = useSelectedBlockId()
  const selected = selectedId === blockId

  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuMode, setMenuMode] = useState<InsertMode>('after')
  const menuOpen = Boolean(menuAnchor)

  const openInsertMenu = (mode: InsertMode) => (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    setMenuMode(mode)
    setMenuAnchor(e.currentTarget)
  }

  const handleSelect = (type: Block['type']) => {
    if (menuMode === 'before') insertBlockBefore(blockId, type)
    else insertBlockAfter(blockId, type)
  }

  return (
    <SelectableShell
      kind="block"
      id={blockId}
      selected={selected}
      outlineOffset="2px"
      hoverOutline="1px dashed #4a9eff"
      hoverReveals={['block-controls', 'block-insert']}>
      <HoverToolbar
        className="block-controls"
        sx={{
          top: 0,
          right: 0,
          transform: 'translateY(-50%)',
          background: 'white',
          border: '1px solid #4a9eff',
          borderRadius: 0.5,
          px: 0.25,
          py: '1px',
          zIndex: 14,
        }}>
        <TooltipIconButton title="Block 속성 편집" icon={Build} onClick={stopAnd(() => setSelection({ kind: 'block', id: blockId }))} />
        <TooltipIconButton title="위로 이동" icon={ArrowUpward} disabled={isFirst} onClick={stopAnd(() => moveBlock(blockId, 'up'))} />
        <TooltipIconButton title="아래로 이동" icon={ArrowDownward} disabled={isLast} onClick={stopAnd(() => moveBlock(blockId, 'down'))} />
        <TooltipIconButton title="복제" icon={ContentCopy} onClick={stopAnd(() => duplicateBlock(blockId))} />
        {canDelete && (
          <TooltipIconButton
            title="블록 삭제"
            icon={Close}
            sx={{
              color: '#d04',
              '&:hover': { background: '#d04', color: 'white' },
            }}
            onClick={stopAnd(() => removeBlock(blockId))}
          />
        )}
      </HoverToolbar>

      {children}

      <InsertHandle position="before" forceVisible={menuOpen} onOpen={openInsertMenu('before')} />
      <InsertHandle position="after" forceVisible={menuOpen} onOpen={openInsertMenu('after')} />

      <BlockTypeMenu anchorEl={menuAnchor} open={menuOpen} onClose={() => setMenuAnchor(null)} onSelect={handleSelect} />
    </SelectableShell>
  )
}
