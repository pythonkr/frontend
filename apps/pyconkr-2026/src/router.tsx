import { createBrowserRouter } from 'react-router'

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
import { MyTimetablePage } from './components/pages/my-timetable.tsx'
import { RootErrorPage } from './components/pages/root-error.tsx'
import { StoreCartPage } from './components/pages/store/cart.tsx'
import { StoreOrderHistoriesPage } from './components/pages/store/order-histories.tsx'
import { StoreThankYouPage } from './components/pages/store/thank-you.tsx'
import { EVENT_NAME } from './consts'

export const router = createBrowserRouter([
  {
    element: <App eventName={EVENT_NAME} />,
    errorElement: <RootErrorPage />,
    children: [
      {
        element: <MainLayout header={<Header />} footer={<Footer />} sponsor={<SponsorBanner tintedTiles coloredTags hideWhenEmpty />} />,
        children: [
          { path: '/preview', element: <MDXPreviewPage /> },
          { path: '/account/sign-in', element: <ShopSignInPage /> },
          { path: '/my-timetable', element: <MyTimetablePage /> },
          { path: '/store/cart', element: <StoreCartPage /> },
          { path: '/store/order-histories', element: <StoreOrderHistoriesPage /> },
          { path: '/store/thank-you-for-your-purchase', element: <StoreThankYouPage /> },
          { path: '/sponsors/:id', element: <SponsorDetailPage framedLogo coloredTags /> },
          { path: '/presentations/:id', element: <PresentationDetailPage showTitleBanner={false} fixKoreaTimeZone wrapSpeakerOnMobile /> },
          { path: '/pages/:id', element: <PageIdParamRenderer /> },
          { path: '*', element: <RouteRenderer /> },
        ],
      },
    ],
  },
])
