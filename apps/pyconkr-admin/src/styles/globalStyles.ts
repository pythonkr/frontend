import { createTheme } from '@mui/material/styles'

import { SYSTEM_FONT_FAMILY } from '@frontend/common/styles/fonts'
import { PYCONKR2025_PALETTE } from '@frontend/common/styles/pyconkr2025-palette'

export const muiTheme = createTheme({
  typography: { fontFamily: SYSTEM_FONT_FAMILY },
  palette: PYCONKR2025_PALETTE,
})
