import type { PaletteOptions } from '@mui/material/styles'

/** 2025 사이트 팔레트(모바일 헤더·내비 색 제외). admin의 페이지 미리보기 테마도 이 팔레트를 쓴다. */
export const PYCONKR2025_PALETTE = {
  primary: {
    main: '#259299',
    light: '#B6D8D7',
    dark: '#126D7F',
    nonFocus: '#7AB2B3',
  },
  secondary: {
    main: '#259299',
    light: '#B6D8D7',
    dark: '#126D7F',
  },
  highlight: {
    main: '#E17101',
    light: '#EE8D74',
    dark: '#C66900',
    contrastText: '#FFFFFF',
  },
  text: {
    primary: '#000000',
    secondary: '#666666',
    disabled: '#999999',
  },
  background: {
    default: '#FFFFFF',
    paper: '#FFFFFF',
  },
  common: {
    black: '#000000',
    white: '#FFFFFF',
  },
  error: {
    main: '#d32f2f',
    light: '#ef5350',
    dark: '#c62828',
  },
  warning: {
    main: '#ed6c02',
    light: '#ff9800',
    dark: '#e65100',
  },
  info: {
    main: '#0288d1',
    light: '#03a9f4',
    dark: '#01579b',
  },
  success: {
    main: '#2e7d32',
    light: '#4caf50',
    dark: '#1b5e20',
  },
} satisfies PaletteOptions
