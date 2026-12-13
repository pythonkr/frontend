import { createBrowserRouter } from 'react-router'

import { IS_DEBUG_ENV } from '@frontend/common/utils'
import { App } from '@frontend/site/app'
import { MainLayout } from '@frontend/site/components/main-layout'
import { SponsorBanner } from '@frontend/site/components/sponsor-banner'
import { PageIdParamRenderer, RouteRenderer } from '@frontend/site/pages/dynamic-route'
import { MDXPreviewPage } from '@frontend/site/pages/mdx-preview'
import { PresentationDetailPage } from '@frontend/site/pages/presentation-detail'
import { ShopSignInPage } from '@frontend/site/pages/sign-in'
import { SponsorDetailPage } from '@frontend/site/pages/sponsor-detail'

import Footer from './components/layout/Footer'
import Header from './components/layout/Header'
import { Test } from './components/pages/test.tsx'
import { EVENT_NAME } from './consts'

export const router = createBrowserRouter([
  {
    element: <App eventName={EVENT_NAME} />,
    children: [
      {
        element: (
          <MainLayout
            header={<Header />}
            footer={<Footer />}
            sponsor={<SponsorBanner tintedTiles={false} coloredTags={false} hideWhenEmpty={false} />}
          />
        ),
        children: [
          ...(IS_DEBUG_ENV ? [{ path: '/debug', element: <Test /> }] : []),
          { path: '/preview', element: <MDXPreviewPage /> },
          { path: '/account/sign-in', element: <ShopSignInPage /> },
          { path: '/sponsors/:id', element: <SponsorDetailPage framedLogo={false} coloredTags={false} /> },
          { path: '/presentations/:id', element: <PresentationDetailPage showTitleBanner fixKoreaTimeZone={false} wrapSpeakerOnMobile={false} /> },
          { path: '/pages/:id', element: <PageIdParamRenderer /> },
          { path: '*', element: <RouteRenderer /> },
        ],
      },
    ],
  },
])
