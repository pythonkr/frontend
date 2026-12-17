import type { CSSProperties } from 'react'

import type {
  ButtonBlock,
  Column,
  DescriptionListBlock,
  HeadingBlock,
  HrBlock,
  ImageBlock,
  OrderedListBlock,
  Row,
  TextBlock,
} from '@frontend/mail-editor/types/schema'

type BorderStyles = {
  borderWidth?: number
  borderStyle?: 'none' | 'solid' | 'dashed' | 'dotted' | 'double'
  borderColor?: string
}

export const paddingValue = (y: number | undefined, x: number | undefined): string | undefined => {
  if (y === undefined && x === undefined) return undefined
  return `${y ?? 0}px ${x ?? 0}px`
}

export const borderStyleProps = (s: BorderStyles | undefined): CSSProperties => {
  if (!s) return {}
  return {
    borderWidth: s.borderWidth,
    borderStyle: s.borderStyle,
    borderColor: s.borderColor,
  }
}

// 줄 높이 기본값 24px은 기본 글자 크기에 맞춘 값이라, 글자 크기를 지정했다면 줄이 겹치지 않도록 넣지 않는다.
export const textStyle = (s: TextBlock['styles']): CSSProperties => ({
  fontSize: `${s?.fontSize ?? 14}px`,
  lineHeight: s?.lineHeight ?? (s?.fontSize === undefined ? '24px' : undefined),
  color: s?.color,
  textAlign: s?.textAlign,
  margin: 0,
})

export const headingStyle = (s: HeadingBlock['styles']): CSSProperties => ({ color: s?.color, textAlign: s?.textAlign, margin: 0 })

export const buttonStyle = (s: ButtonBlock['styles']): CSSProperties => {
  if (!s) return {}
  return {
    backgroundColor: s.backgroundColor,
    color: s.color,
    borderRadius: s.borderRadius,
    padding: paddingValue(s.paddingY, s.paddingX),
    fontSize: s.fontSize !== undefined ? `${s.fontSize}px` : undefined,
    width: s.width,
    ...borderStyleProps(s),
  }
}

export const buttonContainerStyle = (s: ButtonBlock['styles']): CSSProperties => ({ display: 'block', textAlign: s?.textAlign })

export const imageContainerStyle = (s: ImageBlock['styles']): CSSProperties => ({ display: 'block', textAlign: s?.textAlign })

export const imageInlineStyle = (s: ImageBlock['styles']): CSSProperties => ({
  display: 'inline-block',
  verticalAlign: 'middle',
  borderRadius: s?.borderRadius,
  ...borderStyleProps(s),
})

export const descriptionListStyle = (s: DescriptionListBlock['styles']): CSSProperties => ({
  color: s?.color,
  fontSize: s?.fontSize !== undefined ? `${s.fontSize}px` : undefined,
  lineHeight: s?.lineHeight,
  margin: 0,
})

export const listStyle = (s: OrderedListBlock['styles']): CSSProperties => ({ ...descriptionListStyle(s), paddingLeft: 24 })

export const DEFAULT_HR_COLOR = '#eaeaea'

export const hrStyle = (s: HrBlock['styles']): CSSProperties => ({
  width: '100%',
  border: 'none',
  // 저장된 색이 잘못된 값이어도 기본 구분선은 남도록 따로 덮어쓴다.
  borderTop: `1px solid ${DEFAULT_HR_COLOR}`,
  borderColor: s?.color ?? DEFAULT_HR_COLOR,
  borderTopWidth: s?.thickness ?? 1,
})

export const rowSectionStyle = (s: Row['styles']): CSSProperties => {
  if (!s) return {}
  return {
    backgroundColor: s.backgroundColor,
    padding: paddingValue(s.paddingY, s.paddingX),
    textAlign: s.textAlign,
    borderRadius: s.borderRadius,
    ...borderStyleProps(s),
  }
}

export const DEFAULT_CONTENT_WIDTH = 600

export const rowTotalWidth = (row: Row): number => row.columns.reduce((sum, c) => sum + (c.width || 1), 0)

export const columnTdStyle = (col: Column, totalWidth: number): CSSProperties => {
  const safeWidth = col.width || 1
  const widthPct = `${((safeWidth / totalWidth) * 100).toFixed(4)}%`
  return {
    width: widthPct,
    verticalAlign: col.styles?.verticalAlign,
    backgroundColor: col.styles?.backgroundColor,
    borderRadius: col.styles?.borderRadius,
    ...borderStyleProps(col.styles),
  }
}

export const columnPadding = (col: Column): string | undefined => paddingValue(col.styles?.paddingY, col.styles?.paddingX)
