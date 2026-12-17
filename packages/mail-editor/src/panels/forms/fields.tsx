import { Add, ArrowDownward, ArrowUpward, Close } from '@mui/icons-material'
import { Box, Button, FormControl, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useRef, useState, type FC, type MouseEvent } from 'react'

import { TooltipIconButton } from '@frontend/mail-editor/components/tooltip-icon-button'
import { InlineTextEditor } from '@frontend/mail-editor/editor/inline-text-editor'
import type { SelectOption } from '@frontend/mail-editor/editor/schemas'
import { withSwapped } from '@frontend/mail-editor/utils/array'
import { preventLinkNavigation } from '@frontend/mail-editor/utils/events'
import { sanitizeHtml } from '@frontend/mail-editor/utils/html'
import type { ValidationResult } from '@frontend/mail-editor/utils/validation'

type ClickToEditFieldProps = {
  label: string
  value: string
  onCommit: (v: string) => void
}

const ClickToEditField: FC<ClickToEditFieldProps> = ({ label, value, onCommit }) => {
  // 입력하는 대로 커밋되므로, 취소하면 되돌릴 값을 들고 있는다. 편집 중이 아니면 undefined.
  const [original, setOriginal] = useState<string>()
  return (
    <Box>
      <Typography sx={{ fontSize: 11, color: 'text.secondary', mb: 0.5 }}>{label}</Typography>
      {original !== undefined ? (
        <InlineTextEditor
          initialHtml={value}
          toolbarPosition="inline"
          onChange={(v) => {
            if (v !== value) onCommit(v)
          }}
          onCommit={(v) => {
            if (v !== value) onCommit(v)
            setOriginal(undefined)
          }}
          onCancel={() => {
            if (value !== original) onCommit(original)
            setOriginal(undefined)
          }}
        />
      ) : (
        <Box
          onClick={(e) => {
            preventLinkNavigation(e)
            setOriginal(value)
          }}
          sx={{
            minHeight: 36,
            px: 1.5,
            py: 1,
            borderRadius: 1,
            border: '1px solid rgba(0,0,0,0.23)',
            cursor: 'text',
            fontSize: 14,
            lineHeight: 1.5,
            '&:hover': { borderColor: 'rgba(0,0,0,0.5)' },
          }}>
          {value ? (
            <Box component="span" dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }} />
          ) : (
            <Typography component="span" sx={{ color: 'text.disabled', fontStyle: 'italic' }}>
              (비어있음)
            </Typography>
          )}
        </Box>
      )}
    </Box>
  )
}

const useImeSafeBinding = (
  external: string,
  onCommit: (v: string) => void,
  options?: {
    blockingValidate?: (v: string) => ValidationResult
    // An empty value is never committed; leaving the field restores the stored value.
    required?: boolean
  }
) => {
  const [local, setLocal] = useState(external)
  const composingRef = useRef(false)
  const focusedRef = useRef(false)
  const blockingValidate = options?.blockingValidate
  const required = options?.required ?? false
  const commitLive = !blockingValidate
  const commitsLive = (v: string) => commitLive && v !== external && !(required && v === '')

  useEffect(() => {
    if (!focusedRef.current) setLocal(external)
  }, [external])

  const tryCommit = (v: string) => {
    if (required && v === '') {
      setLocal(external)
      return
    }
    if (blockingValidate) {
      const result = blockingValidate(v)
      if (!result.ok) {
        window.alert(result.message)
        setLocal(external)
        return
      }
    }
    if (v !== external) onCommit(v)
  }

  return {
    value: local,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const v = e.target.value
      setLocal(v)
      if (!composingRef.current && commitsLive(v)) onCommit(v)
    },
    onCompositionStart: () => {
      composingRef.current = true
    },
    onCompositionEnd: (e: React.CompositionEvent<Element>) => {
      composingRef.current = false
      const v = (e.target as HTMLInputElement).value
      setLocal(v)
      if (commitsLive(v)) onCommit(v)
    },
    onFocus: () => {
      focusedRef.current = true
    },
    onBlur: () => {
      focusedRef.current = false
      tryCommit(local)
    },
  }
}

type DeferredTextFieldProps = {
  label: string
  value: string
  onCommit: (v: string) => void
  blockingValidate?: (v: string) => ValidationResult
  required?: boolean
} & Omit<
  React.ComponentProps<typeof TextField>,
  'value' | 'onChange' | 'onBlur' | 'onFocus' | 'onCompositionStart' | 'onCompositionEnd' | 'label' | 'required'
>

export const DeferredTextField: FC<DeferredTextFieldProps> = ({ label, value, onCommit, blockingValidate, required, ...rest }) => {
  const binding = useImeSafeBinding(value, onCommit, { blockingValidate, required })
  return <TextField {...rest} label={label} {...binding} size="small" fullWidth />
}

type DeferredNumberFieldProps = {
  label: string
  value: number | undefined
  onCommit: (v: number | undefined) => void
  required?: boolean
}

export const DeferredNumberField: FC<DeferredNumberFieldProps> = ({ label, value, onCommit, required }) => {
  const toStr = (v: number | undefined) => (v === undefined ? '' : String(v))
  const binding = useImeSafeBinding(
    toStr(value),
    (s) => {
      if (s === '') {
        if (value !== undefined) onCommit(undefined)
        return
      }
      const next = Number(s)
      if (!Number.isFinite(next)) return
      if (next !== value) onCommit(next)
    },
    { required }
  )
  return <TextField label={label} type="number" {...binding} size="small" fullWidth />
}

type DeferredColorFieldProps = {
  label: string
  // The actual stored value; `undefined` means the color is not set (transparent / inherited).
  value: string | undefined
  // Color the native picker starts from while the field is unset (never committed on its own).
  seed: string
  onCommit: (v: string | undefined) => void
}

export const DeferredColorField: FC<DeferredColorFieldProps> = ({ label, value, seed, onCommit }) => {
  const isSet = value !== undefined && value !== ''
  const binding = useImeSafeBinding(value ?? '', (v) => onCommit(v === '' ? undefined : v))
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Box sx={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
        <input
          type="color"
          aria-label={`${label} 색상 선택`}
          value={isSet ? value : seed}
          onChange={(e) => onCommit(e.target.value)}
          style={{
            width: 36,
            height: 36,
            border: '1px solid rgba(0,0,0,0.23)',
            borderRadius: 4,
            padding: 0,
            cursor: 'pointer',
            background: 'transparent',
            display: 'block',
          }}
        />
        {/* Diagonal "no color" slash while unset, so the seeded swatch isn't mistaken for an applied color. */}
        {!isSet && (
          <Box
            aria-hidden
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: '4px',
              pointerEvents: 'none',
              background: 'linear-gradient(to top right, transparent 0 44%, #d32f2f 44% 56%, transparent 56% 100%)',
            }}
          />
        )}
      </Box>
      <TextField label={label} {...binding} placeholder="(미설정)" size="small" fullWidth />
      {isSet && <TooltipIconButton title="색상 지우기" icon={Close} onClick={() => onCommit(undefined)} />}
    </Stack>
  )
}

type SelectFieldProps = {
  label: string
  value: string | number | undefined
  options: readonly SelectOption[]
  onCommit: (v: string | number) => void
}

export const SelectField: FC<SelectFieldProps> = ({ label, value, options, onCommit }) => {
  const strValue = value !== undefined ? String(value) : ''
  return (
    <FormControl size="small" fullWidth>
      <InputLabel>{label}</InputLabel>
      <Select
        value={strValue}
        label={label}
        onChange={(e) => {
          const sv = e.target.value
          const match = options.find((o) => String(o.value) === sv)
          if (match) onCommit(match.value)
        }}>
        {options.map((opt) => (
          <MenuItem key={String(opt.value)} value={String(opt.value)}>
            {opt.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}

const useListItems = <T,>(items: readonly T[], onCommit: (v: T[]) => void) => {
  // 항목의 위치가 바뀌면 key를 바꿔 열려 있던 편집기를 닫는다. 그대로 두면 다른 항목에 내용을 쓴다.
  const [revision, setRevision] = useState(0)
  const rearrange = (next: T[]) => {
    setRevision((r) => r + 1)
    onCommit(next)
  }
  return {
    keyOf: (i: number) => `${revision}-${i}`,
    removeItem: (i: number) => rearrange(items.filter((_, idx) => idx !== i)),
    moveItem: (i: number, dir: 'up' | 'down') => {
      const next = withSwapped(items, i, dir === 'up' ? i - 1 : i + 1)
      if (next) rearrange(next)
    },
  }
}

// 누르는 순간 편집기가 blur로 닫히면 버튼이 밀려 클릭이 무시되므로 포커스를 유지한다.
const keepFocus = (e: MouseEvent) => e.preventDefault()

type ListItemButtonsProps = {
  index: number
  count: number
  onMove: (i: number, dir: 'up' | 'down') => void
  onRemove: (i: number) => void
}

const ListItemButtons: FC<ListItemButtonsProps> = ({ index, count, onMove, onRemove }) => (
  <>
    <TooltipIconButton title="위로" icon={ArrowUpward} disabled={index === 0} onMouseDown={keepFocus} onClick={() => onMove(index, 'up')} />
    <TooltipIconButton
      title="아래로"
      icon={ArrowDownward}
      disabled={index === count - 1}
      onMouseDown={keepFocus}
      onClick={() => onMove(index, 'down')}
    />
    <TooltipIconButton title="삭제" icon={Close} disabled={count <= 1} onMouseDown={keepFocus} onClick={() => onRemove(index)} />
  </>
)

type StringListFieldProps = {
  label: string
  value: readonly string[]
  onCommit: (v: string[]) => void
}

export const StringListField: FC<StringListFieldProps> = ({ label, value, onCommit }) => {
  const items = value
  const updateItem = (i: number, next: string) => onCommit(items.map((item, idx) => (idx === i ? next : item)))
  const addItem = () => onCommit([...items, ''])
  const { keyOf, moveItem, removeItem } = useListItems(items, onCommit)
  return (
    <Box>
      {label && <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.5 }}>{label}</Typography>}
      <Stack spacing={0.5}>
        {items.map((item, i) => (
          <Stack key={keyOf(i)} direction="row" spacing={0.5} sx={{ alignItems: 'flex-end' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <ClickToEditField label={`${i + 1}`} value={item} onCommit={(v) => updateItem(i, v)} />
            </Box>
            <ListItemButtons index={i} count={items.length} onMove={moveItem} onRemove={removeItem} />
          </Stack>
        ))}
        <Button
          startIcon={<Add />}
          size="small"
          variant="outlined"
          onMouseDown={keepFocus}
          onClick={addItem}
          sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
          항목 추가
        </Button>
      </Stack>
    </Box>
  )
}

export type DescriptionItem = { term: string; description: string }

type DescriptionItemsFieldProps = {
  label: string
  value: readonly DescriptionItem[]
  onCommit: (v: DescriptionItem[]) => void
}

export const DescriptionItemsField: FC<DescriptionItemsFieldProps> = ({ label, value, onCommit }) => {
  const items = value
  const updateItem = (i: number, patch: Partial<DescriptionItem>) => onCommit(items.map((item, idx) => (idx === i ? { ...item, ...patch } : item)))
  const addItem = () => onCommit([...items, { term: '용어', description: '정의' }])
  const { keyOf, moveItem, removeItem } = useListItems(items, onCommit)
  return (
    <Box>
      {label && <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 0.5 }}>{label}</Typography>}
      <Stack spacing={1}>
        {items.map((item, i) => (
          <Stack key={keyOf(i)} spacing={0.5} sx={{ p: 1, border: '1px solid #eee', borderRadius: 0.5 }}>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <Typography sx={{ fontSize: 11, color: 'text.secondary', flex: 1 }}>#{i + 1}</Typography>
              <ListItemButtons index={i} count={items.length} onMove={moveItem} onRemove={removeItem} />
            </Stack>
            <ClickToEditField label="용어" value={item.term} onCommit={(v) => updateItem(i, { term: v })} />
            <ClickToEditField label="정의" value={item.description} onCommit={(v) => updateItem(i, { description: v })} />
          </Stack>
        ))}
        <Button
          startIcon={<Add />}
          size="small"
          variant="outlined"
          onMouseDown={keepFocus}
          onClick={addItem}
          sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
          항목 추가
        </Button>
      </Stack>
    </Box>
  )
}
