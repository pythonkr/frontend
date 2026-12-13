import { evaluate } from '@mdx-js/mdx'
import * as provider from '@mdx-js/react'
import {
  CircularProgress,
  darken,
  lighten,
  Paper,
  styled,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  type Theme,
  Typography,
  useTheme,
} from '@mui/material'
import { ErrorBoundary } from '@suspensive/react'
import type { MDXComponents } from 'mdx/types'
import { type ComponentProps, createContext, type FC, type ReactNode, useContext, useEffect, useState } from 'react'
import * as runtime from 'react/jsx-runtime'
import remarkGfm from 'remark-gfm'
import { isEmpty } from 'remeda'

import { rtrim } from '@frontend/common/utils/string'

import { ErrorFallback } from './error-handler'
import { StyledDivider } from './mdx-components/styled-divider'
import { SubContentContainer } from './mdx-components/sub-content-container'
import { MDXLink } from './mdx-link'

const REGISTERED_KEYWORDS = [
  'import',
  'export',
  'const',
  'let',
  'function',
  'class',
  'if',
  'else',
  'for',
  'while',
  'return',
  'switch',
  'case',
  'break',
  'continue',
  ',',
  ';',
  '{',
  '}',
]

// 좁은 화면에서는 목록의 들여쓰기(기본 padding-inline-start: 40px)를 제거한다.
// padding을 0으로 두면 기본값(outside)에서 마커가 바깥으로 잘리므로 inside로 함께 둔다.
const responsiveListStyle = (theme: Theme) => ({
  [theme.breakpoints.down('sm')]: {
    paddingInlineStart: 0,
    listStylePosition: 'inside' as const,
  },
})
const StyledUl = styled('ul')(({ theme }) => responsiveListStyle(theme))
const StyledOl = styled('ol')(({ theme }) => responsiveListStyle(theme))

// pre 안의 code 는 블록 코드라 인라인 코드 스타일을 적용하지 않는다
const InlineCodeContext = createContext(true)

const MDXCode: FC<ComponentProps<'code'>> = (props) => {
  const isInline = useContext(InlineCodeContext)
  const theme = useTheme()
  if (!isInline) return <code {...props} />

  const { mode, background } = theme.palette
  const backgroundColor = mode === 'light' ? darken(background.default, 0.2) : lighten(background.default, 0.2)
  return <code {...props} style={{ borderRadius: theme.shape.borderRadius, padding: '0.1rem', backgroundColor }} />
}

const MDXPre: FC<ComponentProps<'pre'>> = ({ children, ...props }) => (
  <Paper {...props} component="pre" elevation={2} sx={{ p: 1, color: 'text.secondary', overflow: 'auto' }}>
    <InlineCodeContext.Provider value={false}>{children}</InlineCodeContext.Provider>
  </Paper>
)

const CustomMDXComponents: MDXComponents = {
  h1: (props) => <h1 style={{ margin: 0 }} {...props} />,
  h2: (props) => <h2 style={{ margin: 0 }} {...props} />,
  h3: (props) => <h3 style={{ margin: 0 }} {...props} />,
  h4: (props) => <h4 style={{ margin: 0 }} {...props} />,
  h5: (props) => <h5 style={{ margin: 0 }} {...props} />,
  h6: (props) => <h6 style={{ margin: 0 }} {...props} />,
  strong: (props) => <strong {...props} />,
  a: (props) => <MDXLink {...props} />,
  hr: (props) => <StyledDivider {...props} />,
  img: (props) => <img style={{ maxWidth: '100%' }} alt="" {...props} />,
  em: (props) => <em {...props} />,
  ul: (props) => <StyledUl {...props} />,
  ol: (props) => <StyledOl {...props} />,
  li: (props) => <li {...props} />,
  table: (props) => (
    <TableContainer>
      <Table {...props} />
    </TableContainer>
  ),
  thead: (props) => <TableHead {...props} />,
  tbody: (props) => <TableBody {...props} />,
  tfoot: (props) => <TableFooter {...props} />, // MDX에서는 <tfoot>을 사용하지 않지만, 호환성을 위해 추가합니다.
  tr: (props) => <TableRow {...props} />,
  th: (props) => <TableCell {...props} />,
  td: (props) => <TableCell {...props} />,
  Content: (props) => <SubContentContainer {...props} />,
  // 아래는 지원 종료된 mui-mdx-components에서 옮긴 기본 매핑
  p: (props) => <Typography {...props} component="p" variant="body1" />,
  blockquote: (props) => (
    <Paper {...props} component="blockquote" square elevation={1} sx={{ pl: 1, pt: 0.5, pb: 0.5, pr: 0.5, color: 'text.secondary', borderLeft: 3 }} />
  ),
  pre: MDXPre,
  code: MDXCode,
  wrapper: (props) => <div {...props} className="markdown-body" />,
}

const lineFormatterForMDX = (line: string) => {
  if (isEmpty(line.trim())) return '\n'

  const trimmedLine = rtrim(line)

  // import / export / const문을 위한 꼼수 - import문 다음 줄은 반드시 빈 줄이어야 합니다.
  // 그러나 \n\n으로 변환할 경우, 다음 단계에서 <br />로 변환되므로, import문 다음에 공백이 있는 줄을 넣어서 <br />로 변환되지 않도록 합니다.
  if (REGISTERED_KEYWORDS.some((keyword) => trimmedLine.startsWith(keyword) || trimmedLine.endsWith(keyword))) {
    return `${trimmedLine}\n \n`
  }

  // Table인 경우, 뒤에 공백을 추가하지 않습니다.
  if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|')) return `${trimmedLine}\n`

  return `${trimmedLine}  \n`
}

type MDXRendererPropType = {
  text: string
  resetKey?: number
  format?: 'mdx' | 'md'
  baseUrl: string
  mdxComponents?: MDXComponents
}

export const MDXRenderer: FC<MDXRendererPropType> = ({ text, resetKey, format, baseUrl, mdxComponents }) => {
  const [state, setState] = useState<{
    component: ReactNode
    resetKey: number
  }>({
    component: <CircularProgress />,
    resetKey: Math.random(),
  })

  const setRenderResult = (component: ReactNode) => setState((prev) => ({ ...prev, component: component }))
  const setRandomResetKey = () => setState((prev) => ({ ...prev, resetKey: Math.random() }))

  useEffect(() => {
    ;(async () => {
      try {
        // 원래 MDX는 각 줄의 마지막에 공백 2개가 있어야 줄바꿈이 되고, 또 연속 줄바꿈은 무시되지만,
        // 편의성을 위해 렌더러 단에서 공백 2개를 추가하고 연속 줄바꿈을 <br />로 변환합니다.
        let processedText = text.split('\n').map(lineFormatterForMDX).join('')

        if (format === 'md') processedText = processedText.replaceAll(/<br\s*\/?>/g, '\n')
        else processedText = processedText.replaceAll('\n\n', '\n<br />\n')

        const { default: RenderResult } = await evaluate(processedText, {
          ...runtime,
          ...provider,
          format: format || 'md',
          baseUrl,
          remarkPlugins: [remarkGfm],
        })
        setRenderResult(<RenderResult components={{ ...CustomMDXComponents, ...mdxComponents }} />)
      } catch (error) {
        setRenderResult(<ErrorFallback error={error as Error} reset={setRandomResetKey} />)
      }
    })()
  }, [text, resetKey, format, state.resetKey, baseUrl, mdxComponents])

  return (
    <ErrorBoundary fallback={ErrorFallback} resetKeys={[text, resetKey, state.resetKey]}>
      {state.component}
    </ErrorBoundary>
  )
}
