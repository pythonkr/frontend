import { useShallow } from 'zustand/shallow'

import { useDocumentStore } from '@frontend/mail-editor/store/store'
import type { DocumentActions, Selection, UndoControls } from '@frontend/mail-editor/store/types'
import type { Block, Column, EmailDocument, Row, SampleValues } from '@frontend/mail-editor/types/schema'
import { findBlock, findColumn, findRow } from '@frontend/mail-editor/utils/locate'

export const useDocument = <T>(selector: (doc: EmailDocument) => T): T => useDocumentStore((state) => selector(state.doc))

export const useSelection = (): Selection | null => useDocumentStore((state) => state.selection)

export const useShowRawVariables = (): boolean => useDocumentStore((state) => state.showRawVariables)

const NO_SAMPLE_VALUES: SampleValues = {}

export const useSampleValues = (): SampleValues => useDocumentStore((state) => (state.showRawVariables ? NO_SAMPLE_VALUES : state.doc.sampleValues))

export const useSetShowRawVariables = (): ((value: boolean) => void) => useDocumentStore((state) => state.setShowRawVariables)

export const useIsSelected = (kind: 'row' | 'column' | 'block', id: string): boolean =>
  useDocumentStore((state) => state.selection?.kind === kind && state.selection.id === id)

export const useSelectedTarget = ():
  | { kind: 'document'; obj: EmailDocument }
  | { kind: 'row'; obj: Row }
  | { kind: 'column'; obj: Column }
  | { kind: 'block'; obj: Block }
  | null =>
  useDocumentStore(
    useShallow((state) => {
      const sel = state.selection
      if (!sel) return null
      switch (sel.kind) {
        case 'document':
          return { kind: 'document' as const, obj: state.doc }
        case 'row': {
          const row = findRow(state.doc, sel.id)
          return row ? { kind: 'row' as const, obj: row } : null
        }
        case 'column': {
          const col = findColumn(state.doc, sel.id)
          return col ? { kind: 'column' as const, obj: col } : null
        }
        case 'block': {
          const b = findBlock(state.doc, sel.id)
          return b ? { kind: 'block' as const, obj: b } : null
        }
      }
    })
  )

export const useActions = (): Omit<DocumentActions, 'resetDocument'> =>
  useDocumentStore(
    useShallow((state) => ({
      addRow: state.addRow,
      removeRow: state.removeRow,
      moveRow: state.moveRow,
      duplicateRow: state.duplicateRow,
      insertColumnBefore: state.insertColumnBefore,
      insertColumnAfter: state.insertColumnAfter,
      moveColumn: state.moveColumn,
      removeColumn: state.removeColumn,
      insertBlockBefore: state.insertBlockBefore,
      insertBlockAfter: state.insertBlockAfter,
      removeBlock: state.removeBlock,
      moveBlock: state.moveBlock,
      duplicateBlock: state.duplicateBlock,
      updateFieldAt: state.updateFieldAt,
      setSampleValue: state.setSampleValue,
      removeSampleValue: state.removeSampleValue,
      setSelection: state.setSelection,
    }))
  )

export const useUndo = (): UndoControls =>
  useDocumentStore(
    useShallow((state) => ({
      undo: state.undo,
      redo: state.redo,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
    }))
  )
