import { CircularProgress, Typography } from '@mui/material'
import type { CSSProperties, FC, ReactNode } from 'react'

type Props = {
  /** 템플릿 렌더 mutation의 상태 */
  render: { isPending: boolean; isError: boolean; data?: string }
  frameTitle: string
  /** iframe 높이 관련 스타일 */
  frameStyle: CSSProperties
  idleHint: ReactNode
  errorText?: string
}

// 템플릿 본문의 스크립트가 admin 권한으로 실행되지 않게 하고, 링크만 새 탭으로 열리게 한다.
export const TEMPLATE_FRAME_SANDBOX = 'allow-popups allow-popups-to-escape-sandbox'

/** 렌더한 템플릿 HTML을 iframe으로 보여준다. 대기·실패·결과 없음은 문구로 표시. */
export const TemplateRenderResult: FC<Props> = ({ render, frameTitle, frameStyle, idleHint, errorText = '미리보기를 불러오지 못했습니다.' }) =>
  render.isPending ? (
    <CircularProgress size={20} />
  ) : render.isError ? (
    <Typography color="error">{errorText}</Typography>
  ) : render.data ? (
    <iframe
      sandbox={TEMPLATE_FRAME_SANDBOX}
      srcDoc={render.data}
      style={{ width: '100%', border: '1px solid #ccc', borderRadius: 4, ...frameStyle }}
      title={frameTitle}
    />
  ) : (
    <Typography
      variant="body2"
      sx={{
        color: 'text.secondary',
      }}>
      {idleHint}
    </Typography>
  )
