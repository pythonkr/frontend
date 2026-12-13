import type { ChangeEvent, Dispatch, SetStateAction } from 'react'

/** 문자열 폼 상태의 한 필드를 TextField의 value·onChange로 묶는다. 예: <TextField {...bind('name_ko')} /> */
export const textFieldBinder =
  <T extends Record<string, unknown>>(values: T, setValues: Dispatch<SetStateAction<T>>) =>
  <K extends keyof T>(key: K) => ({
    value: values[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((p) => ({ ...p, [key]: e.target.value })),
  })
