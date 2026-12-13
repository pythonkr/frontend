import { Language } from '@mui/icons-material'
import { Button, Stack, styled } from '@mui/material'

import { useAppContext, useSetLanguage } from '@frontend/site/contexts/app-context'

export default function LanguageSelector() {
  const { language } = useAppContext()
  const setLanguage = useSetLanguage()
  const toggleLanguage = () => setLanguage(language === 'ko' ? 'en' : 'ko')

  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{
        alignItems: 'center',
      }}>
      <Language sx={{ color: (theme) => theme.palette.primary.nonFocus, w: '1.5rem', h: '1.5rem' }} />
      <LanguageItem onClick={toggleLanguage} selected={language === 'ko'}>
        KO
      </LanguageItem>
      <LanguageItem onClick={toggleLanguage} selected={language === 'en'}>
        EN
      </LanguageItem>
    </Stack>
  )
}

const LanguageItem = styled(Button)<{ selected: boolean }>(({ selected, theme }) => ({
  color: selected ? theme.palette.primary.dark : theme.palette.primary.nonFocus,
  minWidth: 0,
  padding: '0.375rem 0.25rem',
  transition: 'color 0.2s ease',
}))
