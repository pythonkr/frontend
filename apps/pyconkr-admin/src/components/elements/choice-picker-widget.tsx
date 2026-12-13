import type { WidgetProps } from '@rjsf/utils'
import { type FC, useMemo } from 'react'

import { ChoicePicker, type ChoicePickerOption } from '@apps/pyconkr-admin/components/elements/choice-picker'
import type { AdminEditorFieldProps } from '@apps/pyconkr-admin/components/layouts/admin-editor'

export const ChoicePickerWidget: FC<WidgetProps> = (props) => {
  const { id, name, label, schema, required, disabled, readonly, options, registry, onChange } = props
  // rjsf WidgetProps의 value는 항상 any라 여기서 한 번 좁힌다
  const value = props.value as ChoicePickerOption['value'] | undefined
  const choiceApp = options.choiceApp as string | undefined
  const choiceResource = options.choiceResource as string | undefined
  const { fieldProps } = registry.formContext as { fieldProps?: Record<string, AdminEditorFieldProps> }
  const source = useMemo(() => (choiceApp && choiceResource ? { app: choiceApp, resource: choiceResource } : undefined), [choiceApp, choiceResource])

  const pickerOptions = useMemo<ChoicePickerOption[]>(() => {
    if (source) return []
    return options.enumOptions?.map((o) => ({ value: o.value as ChoicePickerOption['value'], label: o.label || String(o.value) })) ?? []
  }, [source, options.enumOptions])

  return (
    <ChoicePicker
      id={id}
      label={label || schema.title}
      source={source}
      options={pickerOptions}
      uploadProfile={fieldProps?.[name]?.uploadProfile}
      value={value ?? null}
      required={required}
      disabled={disabled || readonly}
      onChange={(v) => onChange(v ?? undefined)}
    />
  )
}
