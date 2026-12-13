import './main.css'
import { renderSiteApp } from '@frontend/site/main'

import { PyConKRMDXComponents } from './consts/mdx-components.ts'
import { router } from './router.tsx'
import { globalStyles, muiTheme } from './styles/globalStyles.ts'

renderSiteApp({
  title: 'PyCon Korea 2026',
  faroAppName: 'pyconkr-2026',
  router,
  mdxComponents: PyConKRMDXComponents,
  muiTheme,
  globalStyles,
})
