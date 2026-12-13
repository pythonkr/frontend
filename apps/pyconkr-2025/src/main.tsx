import { renderSiteApp } from '@frontend/site/main'

import { PyConKRMDXComponents } from './consts/mdx-components.ts'
import { router } from './router.tsx'
import { globalStyles, muiTheme } from './styles/globalStyles.ts'

renderSiteApp({
  title: 'PyCon Korea 2025',
  faroAppName: 'pyconkr-2025',
  faroTracing: false,
  router,
  mdxComponents: PyConKRMDXComponents,
  muiTheme,
  globalStyles,
})
