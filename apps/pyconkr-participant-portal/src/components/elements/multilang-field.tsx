import { Box, type SelectProps, Stack, styled, Tab, Tabs, TextField, type TextFieldProps, Typography, useMediaQuery } from '@mui/material'
import { type CSSProperties, type ChangeEvent, type FC, type ReactNode, type SyntheticEvent, useState } from 'react'

import { useAppContext } from '@apps/pyconkr-participant-portal/contexts/app-context'
import { Fieldset, MDXRenderer, MarkdownEditor } from '@frontend/common/components'
import { useCommonContext } from '@frontend/common/hooks/useCommonContext'

import { BlockQuote } from './blockquote'
import { PublicFileSelector } from './public-file-selector'

const ButtonWidth: CSSProperties['width'] = '4.5rem'

const FieldContainer = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'stretch',

  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 0,
  },
}))

const SmallTabs = styled(Tabs)(({ theme }) => ({
  flexGrow: 1,
  width: ButtonWidth,
  minWidth: ButtonWidth,
  minHeight: 'unset',

  '& .MuiTabs-list': {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },

  [theme.breakpoints.down('sm')]: {
    width: '100%',
    minWidth: 'unset',

    '& .MuiTabs-list': {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-start',
    },
  },
}))

const SmallTab = styled(Tab)(({ theme }) => ({
  width: ButtonWidth,
  minWidth: ButtonWidth,
  wordBreak: 'keep-all',
  minHeight: 'unset',
  padding: theme.spacing(0.5, 1),

  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1, 2),
  },
}))

type TranslatedText = {
  ko: string
  en: string
}

type TranslatedNode = {
  ko: ReactNode
  en: ReactNode
}

type MultiLanguageCommonProps = {
  label: TranslatedText
  description?: TranslatedNode
}

type MultiLanguageFieldProps = Omit<TextFieldProps, 'label' | 'defaultValue' | 'value' | 'onChange'> &
  MultiLanguageCommonProps & {
    defaultValue?: TranslatedText
    value?: TranslatedText
    onChange?: (value: string | undefined, language: 'ko' | 'en') => void
  }

const MultiLanguageFieldShell: FC<MultiLanguageCommonProps & { children: (fieldLanguage: 'ko' | 'en') => ReactNode }> = ({
  label,
  description,
  children,
}) => {
  const { language } = useAppContext()
  const [fieldLanguage, setFieldLanguage] = useState<'ko' | 'en'>(language)
  const koreanStr = language === 'ko' ? '한국어' : 'Korean'
  const englishStr = language === 'ko' ? '영어' : 'English'

  const isMobile = useMediaQuery((theme) => theme.breakpoints.down('sm'))
  const tabOrientation = isMobile ? 'horizontal' : 'vertical'

  return (
    <Fieldset legend={label[language]}>
      <Stack spacing={2}>
        {description && <BlockQuote children={<Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }} children={description[language]} />} />}
        <FieldContainer>
          <SmallTabs orientation={tabOrientation} value={fieldLanguage} onChange={(_: SyntheticEvent, v: 'ko' | 'en') => setFieldLanguage(v)}>
            <SmallTab value="ko" sx={{ textTransform: 'none' }} label={koreanStr} />
            <SmallTab value="en" sx={{ textTransform: 'none' }} label={englishStr} />
          </SmallTabs>
          {children(fieldLanguage)}
        </FieldContainer>
      </Stack>
    </Fieldset>
  )
}

export const MultiLanguageField: FC<MultiLanguageFieldProps> = ({ label, description, defaultValue, value, onChange, ...props }) => {
  const { language } = useAppContext()
  return (
    <MultiLanguageFieldShell label={label} description={description}>
      {(fieldLanguage) => (
        <TextField
          label={label[language]}
          defaultValue={defaultValue?.[fieldLanguage]}
          value={value?.[fieldLanguage]}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange?.(event.target.value, fieldLanguage)}
          {...props}
        />
      )}
    </MultiLanguageFieldShell>
  )
}

type MultiLanguageMarkdownFieldProps = {
  disabled?: boolean
  name?: string
  defaultValue?: TranslatedText
  value?: TranslatedText
  onChange?: (value: string | undefined, language: 'ko' | 'en') => void
} & MultiLanguageCommonProps

const MDRendererContainer = styled(Box)<{ fullWidth?: boolean }>(({ theme, fullWidth }) => ({
  width: fullWidth ? '100%' : '50%',
  maxWidth: fullWidth ? '100%' : '50%',
  backgroundColor: '#fff',

  '& .markdown-body': {
    padding: theme.spacing(1, 2),
    width: '100%',
    p: { margin: theme.spacing(2, 0) },
    a: { color: theme.palette.primary.main },
  },
}))

export const MultiLanguageMarkdownField: FC<MultiLanguageMarkdownFieldProps> = ({
  label,
  description,
  defaultValue,
  value,
  onChange,
  disabled,
  ...props
}) => {
  const { baseUrl, mdxComponents } = useCommonContext()
  return (
    <MultiLanguageFieldShell label={label} description={description}>
      {(fieldLanguage) => (
        <Stack direction="row" spacing={2} sx={{ width: '100%', flexGrow: 1 }}>
          {!disabled && (
            <Box sx={{ width: '50%', maxWidth: '50%' }}>
              <MarkdownEditor
                defaultValue={defaultValue?.[fieldLanguage]}
                value={value?.[fieldLanguage]}
                onChange={(v?: string) => onChange?.(v, fieldLanguage)}
                extraCommands={[]}
                {...props}
              />
            </Box>
          )}
          <MDRendererContainer fullWidth={disabled}>
            <MDXRenderer text={value?.[fieldLanguage] || ''} format="md" baseUrl={baseUrl} mdxComponents={mdxComponents} />
          </MDRendererContainer>
        </Stack>
      )}
    </MultiLanguageFieldShell>
  )
}

type MultiLanguagePublicFileSelectProps = Omit<SelectProps<string | null>, 'label'> & MultiLanguageCommonProps

export const MultiLanguagePublicFileSelect: FC<MultiLanguagePublicFileSelectProps> = ({ label, description, ...props }) => {
  const { language } = useAppContext()
  return (
    <MultiLanguageFieldShell label={label} description={description}>
      {() => <PublicFileSelector label={label[language]} {...props} />}
    </MultiLanguageFieldShell>
  )
}
