import { css } from '@emotion/react'
import { createTheme } from '@mui/material/styles'

import { SYSTEM_FONT_FAMILY } from '@frontend/common/styles/fonts'
import { PYCONKR2025_PALETTE } from '@frontend/common/styles/pyconkr2025-palette'

export const muiTheme = createTheme({
  typography: {
    fontFamily: SYSTEM_FONT_FAMILY,
  },
  palette: {
    ...PYCONKR2025_PALETTE,
    mobileHeader: {
      main: {
        background: 'rgba(182, 216, 215, 0.1)',
        text: '#FFFFFF',
        activeLanguage: '#888888',
      },
      sub: {
        background: '#B6D8D7',
        text: 'rgba(18, 109, 127, 0.6)',
        activeLanguage: '#126D7F',
      },
    },
    mobileNavigation: {
      main: {
        background:
          'linear-gradient(0deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.5)), linear-gradient(0deg, rgba(0, 0, 0, 0.15), rgba(0, 0, 0, 0.15))',
        text: '#FFFFFF',
        chip: {
          background: 'rgba(212, 212, 212, 0.5)',
          hover: 'rgba(212, 212, 212, 0.7)',
        },
        divider: 'rgba(255, 255, 255, 0.3)',
        languageToggle: {
          background: 'transparent',
          active: {
            background: 'rgba(255, 255, 255, 0.7)',
            hover: 'rgba(255, 255, 255, 0.8)',
          },
          inactive: {
            hover: 'rgba(255, 255, 255, 0.1)',
          },
        },
      },
      sub: {
        background: '#B6D8D7',
        text: 'rgba(18, 109, 127, 0.9)',
        chip: {
          background: 'rgba(18, 109, 127, 0.2)',
          hover: 'rgba(18, 109, 127, 0.3)',
        },
        divider: 'rgba(18, 109, 127, 0.3)',
        languageToggle: {
          background: 'rgba(255, 255, 255, 0.1)',
          active: {
            background: 'rgba(255, 255, 255, 0.9)',
            hover: 'rgba(255, 255, 255, 1)',
          },
          inactive: {
            hover: 'rgba(255, 255, 255, 0.3)',
          },
        },
      },
    },
  },
})

export const globalStyles = css`
  @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

  html,
  body {
    font-family: ${SYSTEM_FONT_FAMILY};
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    -webkit-touch-callout: none;

    overscroll-behavior: none;
    word-break: keep-all;
    overflow-wrap: break-all;

    -webkit-user-drag: none;
    -khtml-user-drag: none;
    -moz-user-drag: none;
    -o-user-drag: none;
    user-drag: none;

    font-variant-numeric: tabular-nums;
  }

  a {
    text-decoration: none;
    color: inherit;
  }
`
