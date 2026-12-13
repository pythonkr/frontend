import type { WidgetProps } from '@rjsf/utils'
import type { FC } from 'react'

import { ColorInput } from '@apps/pyconkr-admin/components/elements/color-input'

export const ColorPickerWidget: FC<WidgetProps> = (props) => {
  const { id, label, schema, required, disabled, readonly, rawErrors, onChange, onBlur, onFocus } = props
  // rjsf WidgetProps의 value는 항상 any라 여기서 한 번 좁힌다
  const value = props.value as string | null | undefined

  return (
    <ColorInput
      id={id}
      label={label || schema.title}
      value={value ?? null}
      required={required}
      disabled={disabled || readonly}
      error={(rawErrors?.length ?? 0) > 0}
      onChange={onChange}
      onBlur={(e) => onBlur(id, e.target.value)}
      onFocus={(e) => onFocus(id, e.target.value)}
    />
  )
}
