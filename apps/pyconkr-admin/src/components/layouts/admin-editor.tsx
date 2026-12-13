import { Add, Close, Delete, Edit } from '@mui/icons-material'
import {
  Box,
  Button,
  type ButtonProps,
  CircularProgress,
  IconButton,
  Stack,
  styled,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material'
import type { IChangeEvent } from '@rjsf/core'
import type Form from '@rjsf/core'
import MuiForm from '@rjsf/mui'
import type { Field, RJSFSchema, UiSchema } from '@rjsf/utils'
import { customizeValidator } from '@rjsf/validator-ajv8'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import AjvDraft04 from 'ajv-draft-04'
import {
  type ChangeEvent,
  type FC,
  type FormEvent,
  type MouseEventHandler,
  type PropsWithChildren,
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { isArray, isObjectType, isString } from 'remeda'

import { BackendAdminSignInGuard } from '@apps/pyconkr-admin/components/elements/admin-signin-guard'
import { ChoicePicker } from '@apps/pyconkr-admin/components/elements/choice-picker'
import { ChoicePickerWidget } from '@apps/pyconkr-admin/components/elements/choice-picker-widget'
import { ColorPickerWidget } from '@apps/pyconkr-admin/components/elements/color-picker-widget'
import { ErrorFallback } from '@apps/pyconkr-admin/components/elements/error-fallback'
import { IMAGE_FILE_EXTENSIONS, type UploadProfileName } from '@apps/pyconkr-admin/consts/file-extensions'
import { addErrorSnackbar, addSnackbar } from '@apps/pyconkr-admin/utils/snackbar'
import { retrieve } from '@frontend/common/apis/admin-api'
import { LottieDebugPanel, MarkdownEditor, MDXRenderer } from '@frontend/common/components'
import { useBackendAdminClient, useCreateMutation, useRemoveMutation, useSchemaQuery, useUpdateMutation } from '@frontend/common/hooks/useAdminAPI'
import { useCommonContext } from '@frontend/common/hooks/useCommonContext'
import {
  filterPropertiesByLanguageInJsonSchema,
  filterReadOnlyPropertiesInJsonSchema,
  filterWritablePropertiesInJsonSchema,
} from '@frontend/common/utils'

type EditorFormDataEventType = IChangeEvent<Record<string, string>, RJSFSchema, { [k in string]: unknown }>
type onSubmitType = (data: Record<string, string>, event: FormEvent<unknown>) => void

type AppResourceType = { app: string; resource: string }
type AppResourceIdType = AppResourceType & { id?: string }
export type FieldLinkTarget = {
  app: string
  resource: string
}
export type AdminEditorFieldProps = {
  value?: unknown
  hidden?: boolean
  /**
   * Render an "open in new tab" link next to the value pointing at the editor route for the
   * referenced object. Currently applies to the read-only field table only.
   * The field's current value is used as the target id.
   */
  link?: FieldLinkTarget
  uploadProfile?: UploadProfileName
}

type AdminEditorPropsType = PropsWithChildren<{
  onCreated?: (data: Record<string, string>) => void
  onClose?: () => void
  beforeSubmit?: onSubmitType
  afterSubmit?: onSubmitType
  notModifiable?: boolean
  notDeletable?: boolean
  extraReadOnlyData?: Record<string, ReactNode>
  extraActions?: ButtonProps[]
  fieldProps?: Record<string, AdminEditorFieldProps>
}>

const processFile = (event: ChangeEvent<HTMLInputElement>) => {
  if (!event.target.files || event.target.files.length === 0) return Promise.resolve('')

  const f = event.target.files[0]
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (event) => resolve(event.target ? event.target.result : '')
    reader.readAsDataURL(f)
  })
}

const FileField: Field = (p) => (
  <input
    type="file"
    required={p.required}
    disabled={p.disabled}
    defaultValue={p.defaultValue}
    onChange={(event) => void processFile(event).then((value) => p.onChange(value, p.fieldPathId.path))}
  />
)

const M2MSelect: Field = ErrorBoundary.with(
  { fallback: ErrorFallback },
  Suspense.with({ fallback: <CircularProgress /> }, (props) => {
    const uiOptions = props.uiSchema?.['ui:options'] as { choiceApp?: string; choiceResource?: string } | undefined
    // M2M 은 백엔드가 항상 choiceApp/choiceResource 제공 → selectables 로 조회
    const source = uiOptions?.choiceApp && uiOptions?.choiceResource ? { app: uiOptions.choiceApp, resource: uiOptions.choiceResource } : undefined
    const value = (isArray(props.formData) ? props.formData : []).map((v) => String(v))
    return (
      <ChoicePicker
        multiple
        id={props.fieldPathId.$id}
        label={props.name}
        source={source}
        value={value}
        required={props.required}
        disabled={props.disabled || props.readonly}
        onChange={(newValue) => props.onChange(newValue, props.fieldPathId.path)}
      />
    )
  })
)

const MUIStyledFieldset = styled('fieldset')(({ theme }) => ({
  color: theme.palette.text.secondary,
  margin: 0,

  border: `1px solid ${theme.palette.info.main}`,
  borderRadius: theme.shape.borderRadius,
}))

const MDRendererContainer = styled(Box)(({ theme }) => ({
  width: '50%',
  maxWidth: '50%',
  backgroundColor: '#fff',

  '& .markdown-body': {
    width: '100%',
    p: { margin: theme.spacing(2, 0) },
    a: { color: theme.palette.primary.main },
  },
}))

const MDEditorField: Field = ErrorBoundary.with({ fallback: ErrorFallback }, ({ disabled, formData, name, fieldPathId, onChange: rawOnChange }) => {
  const { baseUrl, mdxComponents } = useCommonContext()
  const [valueState, setValueState] = useState<string | undefined>(String(formData ?? ''))
  const onChange = (value?: string) => {
    setValueState(value)
    rawOnChange(value, fieldPathId.path)
  }
  return (
    <MUIStyledFieldset>
      <Typography variant="subtitle2" component="legend" children={name} />
      <Stack direction="row" spacing={2} sx={{ width: '100%', height: '100%', minHeight: '100%', maxHeight: '100%', flexGrow: 1, py: 2 }}>
        <Box sx={{ width: '50%', maxWidth: '50%' }}>
          <MarkdownEditor disabled={disabled} name={name} value={valueState} onChange={onChange} extraCommands={[]} />
        </Box>
        <MDRendererContainer>
          <MDXRenderer text={valueState || ''} format="md" baseUrl={baseUrl} mdxComponents={mdxComponents} />
        </MDRendererContainer>
      </Stack>
    </MUIStyledFieldset>
  )
})

const isImageUrl = (url: string): boolean => {
  try {
    const path = new URL(url).pathname.toLowerCase()
    return IMAGE_FILE_EXTENSIONS.some((ext) => path.endsWith(`.${ext}`))
  } catch {
    return false
  }
}

type ReadOnlyValueFieldStateType = {
  loading: boolean
  blob: Blob | null
  blobText: string | null
  objectUrl: string | null
}

const ReadOnlyValueField: FC<{
  name: string
  value: unknown
  uiSchema: UiSchema
}> = Suspense.with({ fallback: <CircularProgress /> }, ({ name, value, uiSchema }) => {
  const [fieldState, setFieldState] = useState<ReadOnlyValueFieldStateType>({
    loading: true,
    blob: null,
    blobText: null,
    objectUrl: null,
  })

  useEffect(() => {
    void (async () => {
      // ui:field 가 없는 필드도 있다 (`uiSchema[name]` 자체가 undefined) — 옵셔널 체이닝을 빼면 여기서 던지고
      // loading 이 true 로 남아 스피너만 계속 돈다. fetch 실패도 마찬가지라 try/finally 로 반드시 내린다.
      try {
        if (!(isString(value) && value.startsWith('http') && (uiSchema?.[name] as UiSchema | undefined)?.['ui:field'] === 'file')) return

        const blob = await (await fetch(value)).blob()
        const blobText = await blob.text()
        const objectUrl = URL.createObjectURL(blob)
        setFieldState((ps) => ({ ...ps, blob, blobText, objectUrl }))
      } finally {
        setFieldState((ps) => ({ ...ps, loading: false }))
      }
    })()
  }, [value, name, uiSchema])

  // 렌더마다 파싱하면 새 객체가 넘어가 Lottie 애니메이션이 매번 다시 로드된다
  const lottieData = useMemo(
    () => (fieldState.blob?.type.startsWith('application/json') && fieldState.blobText ? (JSON.parse(fieldState.blobText) as unknown) : null),
    [fieldState.blob, fieldState.blobText]
  )

  if (fieldState.loading) return <CircularProgress />

  if ((uiSchema?.[name] as UiSchema | undefined)?.['ui:field'] === 'file' && fieldState.blob) {
    return (
      <Stack
        spacing={2}
        sx={{
          alignItems: 'flex-start',
        }}>
        {fieldState.blob.type.startsWith('image/') && fieldState.objectUrl && (
          <img src={fieldState.objectUrl} alt={name} style={{ maxWidth: '600px', objectFit: 'contain' }} />
        )}
        {lottieData !== null && (
          <Box sx={{ maxWidth: '600px', overflow: 'auto' }}>
            <LottieDebugPanel data={lottieData} />
          </Box>
        )}
        <a href={value as string}>링크</a>
      </Stack>
    )
  }

  if (value === null || value === undefined) return ''
  // ui:field 힌트가 없는 URL 값(예: logo_url). 이미지면 그대로 <img> 로 — blob fetch 와 달리 CORS 를 타지 않는다.
  if (isString(value) && value.startsWith('http')) {
    return (
      <Stack
        spacing={1}
        sx={{
          alignItems: 'flex-start',
        }}>
        {isImageUrl(value) && <Box component="img" src={value} alt={name} sx={{ maxWidth: 300, maxHeight: 200, objectFit: 'contain' }} />}
        <a href={value} target="_blank" rel="noopener noreferrer">
          {value}
        </a>
      </Stack>
    )
  }
  if (typeof value === 'object') {
    return (
      <Box
        component="pre"
        sx={{ m: 0, p: 1, fontSize: '0.85em', whiteSpace: 'pre-wrap', wordBreak: 'break-all', backgroundColor: 'action.hover', borderRadius: 1 }}>
        {JSON.stringify(value, null, 2)}
      </Box>
    )
  }
  return String(value)
})

type InnerAdminEditorStateType = {
  tab: number
  formData: Record<string, string> | undefined
}

const InnerAdminEditor: FC<AppResourceIdType & AdminEditorPropsType> = ErrorBoundary.with(
  { fallback: ErrorFallback },
  Suspense.with(
    { fallback: <CircularProgress /> },
    ({
      app,
      resource,
      id,
      onCreated,
      onClose,
      beforeSubmit,
      afterSubmit,
      extraActions,
      extraReadOnlyData,
      notModifiable,
      notDeletable,
      fieldProps,
      children,
    }) => {
      const navigate = useNavigate()
      const formRef = useRef<Form<Record<string, string>, RJSFSchema, { [k in string]: unknown }> | null>(null)
      const [editorState, setEditorState] = useState<InnerAdminEditorStateType>({
        tab: 0,
        formData: undefined,
      })

      const backendAdminClient = useBackendAdminClient()
      const { data: schemaInfo } = useSchemaQuery(backendAdminClient, app, resource)

      const setTab = (_: SyntheticEvent, tab: number) => setEditorState((ps) => ({ ...ps, tab }))
      const setFormData = (formData?: Record<string, string>) => setEditorState((ps) => ({ ...ps, formData }))
      const appendFormDataState = (data?: Record<string, string>) => setEditorState((ps) => ({ ...ps, formData: { ...ps.formData, ...data } }))
      const selectedLanguage = editorState.tab === 0 ? 'ko' : 'en'
      const notSelectedLanguage = editorState.tab === 0 ? 'en' : 'ko'

      const createMutation = useCreateMutation<Record<string, string>>(backendAdminClient, app, resource)
      const modifyMutation = useUpdateMutation<Record<string, string>>(backendAdminClient, app, resource, id || '')
      const deleteMutation = useRemoveMutation(backendAdminClient, app, resource, id || 'undefined')
      const submitMutation = id ? modifyMutation : createMutation

      const hiddenFields = useMemo(
        () =>
          new Set(
            Object.entries(fieldProps ?? {})
              .filter(([, { hidden }]) => hidden)
              .map(([fieldName]) => fieldName)
          ),
        [fieldProps]
      )

      const initialFieldValues = useMemo(
        () =>
          Object.fromEntries(
            Object.entries(fieldProps ?? {})
              .filter(([, { value }]) => value !== undefined)
              .map(([fieldName, { value }]) => [fieldName, value])
          ) as Record<string, string>,
        [fieldProps]
      )

      useEffect(() => {
        void (async () => {
          if (!id) {
            setFormData(initialFieldValues)
            return
          }

          const initialData = await retrieve<Record<string, string>>(backendAdminClient, app, resource, id)()
          setFormData({ ...initialData, ...initialFieldValues })
        })()
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [app, resource, id, initialFieldValues])

      const onSubmitButtonClick: MouseEventHandler<HTMLButtonElement> = () => formRef.current && formRef.current.submit()

      const onSubmitFunc = (data: EditorFormDataEventType, event: FormEvent) => {
        // react-jsonschema-form에서 주는 formData에는 translation_fields로 필터링된 필드가 빠져있어,
        // 사용자가 특정 탭에서 수정한 후 다른 탭으로 이동해서 수정하게 되면 이전 탭의 수정 내용이 사라지는 문제가 발생함.
        // 따라서, onChange로 항상 값이 추적되는 editorState.formData를 가장 우선적으로 사용함.
        const newFormData = editorState.formData || data.formData || {}
        beforeSubmit?.(newFormData, event)
        submitMutation.mutate(newFormData, {
          onSuccess: (newFormData) => {
            if (!id && onCreated) {
              onCreated(newFormData)
            } else {
              addSnackbar(id ? '저장했습니다.' : '페이지를 생성했습니다.', 'success')
              afterSubmit?.(newFormData, event)
              if (!id && newFormData.id) void navigate(`/${app}/${resource}/${newFormData.id}`)
            }
          },
          onError: addErrorSnackbar,
        })
      }

      const onDeleteFunc = () => {
        if (window.confirm('정말로 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
          deleteMutation.mutate(undefined, {
            onSuccess: () => {
              addSnackbar('삭제했습니다.', 'success')
              void navigate(`/${app}/${resource}`)
            },
            onError: addErrorSnackbar,
          })
        }
      }

      const goToCreateNew = () => void navigate(`/${app}/${resource}/create`)

      if (hiddenFields.size && isObjectType(schemaInfo.schema.properties)) {
        schemaInfo.schema.properties = Object.entries(schemaInfo.schema.properties || {})
          .filter(([key]) => !hiddenFields.has(key))
          .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {} as RJSFSchema)
      }

      const writableSchema = filterPropertiesByLanguageInJsonSchema(
        filterWritablePropertiesInJsonSchema(schemaInfo.schema),
        schemaInfo.translation_fields,
        selectedLanguage
      )
      const readOnlySchema = filterPropertiesByLanguageInJsonSchema(
        filterReadOnlyPropertiesInJsonSchema(schemaInfo.schema),
        schemaInfo.translation_fields,
        selectedLanguage
      )
      const baseUiSchema: UiSchema = schemaInfo.ui_schema
      const uiSchema: UiSchema = useMemo(() => {
        const props = schemaInfo.schema.properties as Record<string, RJSFSchema> | undefined
        const enriched: UiSchema = { ...baseUiSchema }
        for (const [fieldName, fieldUi] of Object.entries(baseUiSchema)) {
          const opts = (fieldUi as UiSchema | undefined)?.['ui:options'] as { choiceResource?: string } | undefined
          const prop = props?.[fieldName]
          if (!opts?.choiceResource || !prop || prop.type === 'array') continue
          enriched[fieldName] = { ...(enriched[fieldName] as UiSchema | undefined), 'ui:widget': 'choice_picker' }
        }
        return enriched
      }, [schemaInfo.schema, baseUiSchema])
      const disabled = createMutation.isPending || modifyMutation.isPending || deleteMutation.isPending
      const title = `${app.toUpperCase()} > ${resource.toUpperCase()} > ${id ? '편집: ' + id : '새 객체 추가'}`

      const notSelectedLangFields = schemaInfo.translation_fields.map((f) => `${f}_${notSelectedLanguage}`)
      const languageFilteredFormData = editorState.formData
        ? Object.entries(editorState.formData)
            .filter(([k]) => !notSelectedLangFields.includes(k))
            .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {} as Record<string, string>)
        : undefined

      const handleCtrlSAction: (this: GlobalEventHandlers, ev: KeyboardEvent) => void = (event) => {
        if (event.key === 's' && (event.ctrlKey || event.metaKey)) {
          console.log('Ctrl+S pressed, executing save action')
          event.preventDefault()
          event.stopPropagation()
          formRef.current?.submit()
        }
      }

      useEffect(() => {
        document.addEventListener('keydown', handleCtrlSAction)
        return () => {
          console.log('Removing event listener for Ctrl+S action')
          document.removeEventListener('keydown', handleCtrlSAction)
        }
      }, [])

      if (editorState.formData === undefined) return <CircularProgress />

      return (
        <Box sx={{ flexGrow: 1, width: '100%', minHeight: '100%' }}>
          <Stack
            direction="row"
            sx={{
              justifyContent: 'space-between',
            }}>
            <Typography variant="h5">{title}</Typography>
            {onClose && <Box children={<IconButton children={<Close />} />} onClick={onClose} />}
          </Stack>
          <Stack direction="row" spacing={2} sx={{ width: '100%', height: '100%', maxWidth: '100%' }}>
            <Tabs orientation="vertical" value={editorState.tab} onChange={setTab} scrollButtons={false}>
              <Tab wrapped label="한국어" />
              <Tab wrapped label="영어" />
            </Tabs>
            <Box sx={{ flexGrow: 1 }}>
              {id && (
                <>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>필드</TableCell>
                        <TableCell>값</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {Object.keys(readOnlySchema.properties || {}).map((key) => {
                        const link = fieldProps?.[key]?.link
                        const value = languageFilteredFormData?.[key]
                        const showLink = link && value !== null && value !== undefined && value !== ''
                        const field = <ReadOnlyValueField name={key} value={value} uiSchema={uiSchema} />
                        return (
                          <TableRow key={key}>
                            <TableCell>{key}</TableCell>
                            <TableCell>{showLink ? <Link to={`/${link.app}/${link.resource}/${value}`}>{field}</Link> : field}</TableCell>
                          </TableRow>
                        )
                      })}
                      {Object.entries(extraReadOnlyData ?? {}).map(([key, value]) => (
                        <TableRow key={`additional-${key}`}>
                          <TableCell>{key}</TableCell>
                          <TableCell>{value}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <br />
                </>
              )}
              <MuiForm
                ref={formRef}
                schema={writableSchema}
                uiSchema={{
                  ...uiSchema,
                  'ui:submitButtonOptions': { norender: true },
                }}
                validator={customizeValidator({ AjvClass: AjvDraft04 })}
                formData={languageFilteredFormData}
                liveValidate="onChange"
                focusOnFirstError
                formContext={{ readonlyAsDisabled: true, fieldProps }}
                onChange={({ formData }) => appendFormDataState(formData as Record<string, string> | undefined)}
                onSubmit={onSubmitFunc}
                disabled={disabled}
                showErrorList={false}
                fields={{ file: FileField, m2m_select: M2MSelect, markdown: MDEditorField }}
                widgets={{ SelectWidget: ChoicePickerWidget, choice_picker: ChoicePickerWidget, color: ColorPickerWidget }}
              />
            </Box>
          </Stack>
          {children}
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'flex-end' }}>
            {id ? (
              <>
                {(extraActions || []).map((p, i) => (
                  <Button key={i} {...p} />
                ))}
                <Button variant="outlined" color="info" onClick={goToCreateNew} disabled={disabled} startIcon={<Add />}>
                  새 객체 추가
                </Button>
                {!notDeletable && (
                  <Button variant="outlined" color="error" onClick={onDeleteFunc} disabled={disabled} startIcon={<Delete />}>
                    삭제
                  </Button>
                )}
                {!notModifiable && (
                  <Button variant="contained" color="primary" onClick={onSubmitButtonClick} disabled={disabled} startIcon={<Edit />}>
                    수정
                  </Button>
                )}
              </>
            ) : (
              <Button type="submit" variant="contained" color="primary" onClick={onSubmitButtonClick} disabled={disabled} startIcon={<Add />}>
                새 객체 추가
              </Button>
            )}
          </Stack>
        </Box>
      )
    }
  )
)

export const AdminEditor: FC<AppResourceIdType & AdminEditorPropsType> = (props) => (
  <BackendAdminSignInGuard>
    <InnerAdminEditor {...props} />
  </BackendAdminSignInGuard>
)

export const AdminEditorCreateRoutePage: FC<AppResourceType & AdminEditorPropsType> = (props) => <AdminEditor {...props} />

export const AdminEditorModifyRoutePage: FC<AppResourceType & AdminEditorPropsType> = Suspense.with({ fallback: <CircularProgress /> }, (props) => {
  const { id } = useParams<{ id?: string }>()
  return <AdminEditor {...props} id={id} />
})
