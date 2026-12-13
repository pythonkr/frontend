import { Language } from '@mui/icons-material'
import { Button, Stack, styled } from '@mui/material'
import type { FC } from 'react'

import { useAppContext, useSetLanguage } from '@frontend/site/contexts/app-context'

/** 헤더의 KO/EN 언어 선택. 누른 언어로 바꾼다. compact면 글자를 줄인다. */
export const LanguageSelector: FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { language } = useAppContext()
  const setLanguage = useSetLanguage()

  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{
        alignItems: 'center',
      }}>
      <Language sx={{ color: (theme) => theme.palette.primary.nonFocus, w: '1.5rem', h: '1.5rem' }} />
      <LanguageItem onClick={() => setLanguage('ko')} selected={language === 'ko'} compact={compact}>
        KO
      </LanguageItem>
      <LanguageItem onClick={() => setLanguage('en')} selected={language === 'en'} compact={compact}>
        EN
      </LanguageItem>
    </Stack>
  )
}

const LanguageItem = styled(Button, { shouldForwardProp: (prop) => prop !== 'selected' && prop !== 'compact' })<{
  selected: boolean
  compact: boolean
}>(({ selected, compact, theme }) => ({
  color: selected ? theme.palette.primary.dark : theme.palette.primary.nonFocus,
  minWidth: 0,
  padding: '0.375rem 0.25rem',
  transition: 'color 0.2s ease',
  ...(compact && { fontSize: '0.75rem' }),
}))
