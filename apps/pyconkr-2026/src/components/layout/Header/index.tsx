import { ArrowForwardIos, OpenInNew } from '@mui/icons-material'
import { Box, Button, CircularProgress, Divider, Stack, styled, type SxProps, type Theme, Typography, useMediaQuery, useTheme } from '@mui/material'
import type { MUIStyledCommonProps } from '@mui/system'
import { type CSSProperties, Fragment } from 'react'
import { Link } from 'react-router'
import { isEmpty, isString } from 'remeda'

import { UserMenuButton } from '@apps/pyconkr-2026/components/layout/UserMenuButton'
import { PyConLogo } from '@apps/pyconkr-2026/components/pycon-logo'
import { CartBadgeButton } from '@frontend/site/components/cart-badge-button'
import { LanguageSelector } from '@frontend/site/components/language-selector'
import { getBreadCrumbs, useDesktopNavigation, visibleChildren } from '@frontend/site/components/navigation'
import { useAppContext } from '@frontend/site/contexts/app-context'

import { MobileHeader } from './Mobile/MobileHeader'

const HeaderHeight: CSSProperties['height'] = '3.625rem'
const BreadCrumbHeight: CSSProperties['height'] = '4.5rem'
const MaxContentWidth: CSSProperties['maxWidth'] = '1366px'

export default function Header() {
  const { title, siteMapNode, currentSiteMapDepth, shouldShowTitleBanner } = useAppContext()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'))
  const { navState, resetDepths, setDepth1, setDepth2, setDepth3, getDepth2Route, getDepth3Route } = useDesktopNavigation()

  if (isMobile) {
    return <MobileHeader />
  }

  const headerStyle: SxProps<Theme> = shouldShowTitleBanner ? {} : { backgroundColor: 'transparent' }

  return (
    <Box sx={{ position: 'relative' }} onMouseLeave={resetDepths}>
      <HeaderContainer sx={headerStyle}>
        <HeaderInner>
          <NavSideElementContainer>
            <Link to="/" onClick={resetDepths}>
              <Stack
                direction="row"
                spacing={0.75}
                sx={{
                  alignItems: 'center',
                }}>
                <PyConLogo style={{ width: 32, height: 32 }} />
                <Typography
                  className="header-title-text"
                  sx={{ color: '#ededde', fontWeight: 600, fontSize: '1.2rem', fontFamily: "'exqtEnglish', 'exqtNumber', 'exqt', 'Pretendard'" }}>
                  PyCon Korea 2026
                </Typography>
              </Stack>
            </Link>
          </NavSideElementContainer>
          {siteMapNode ? (
            <Stack
              direction="row"
              spacing={0.5}
              sx={{
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 0,
              }}>
              {visibleChildren(siteMapNode).map((r) => (
                <Link
                  key={r.id}
                  onClick={resetDepths}
                  target={isString(r.external_link) ? '_blank' : undefined}
                  rel={isString(r.external_link) ? 'noopener noreferrer' : undefined}
                  to={r.external_link || r.route_code}>
                  <NavButton
                    onMouseEnter={() => setDepth1(r)}
                    isActive={navState.depth1?.id === r.id}
                    endIcon={isString(r.external_link) ? <OpenInNew sx={{ fontSize: '0.85rem' }} /> : undefined}>
                    {r.name}
                  </NavButton>
                </Link>
              ))}
            </Stack>
          ) : (
            <CircularProgress size={24} sx={{ color: '#ed5ebd' }} />
          )}

          <NavSideElementContainer sx={{ justifyContent: 'flex-end', gap: 0.5 }}>
            <LanguageSelector compact />
            <CartBadgeButton hideWhenEmpty />
            <UserMenuButton />
          </NavSideElementContainer>
        </HeaderInner>
      </HeaderContainer>

      {navState.depth1 && (
        <NavOuterContainer>
          <NavInnerContainer>
            <Typography variant="h2" sx={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {navState.depth1.name}
            </Typography>
            <Depth1to2Divider flexItem />
            <Stack direction="row" spacing={4}>
              <Stack spacing={1.25}>
                {visibleChildren(navState.depth1).map((r) => (
                  <Depth2Item
                    className={r.id === navState.depth2?.id ? 'active' : ''}
                    key={r.id}
                    onClick={resetDepths}
                    onMouseEnter={() => setDepth2(r)}
                    onMouseLeave={() => isEmpty(navState.depth2?.children ?? {}) && setDepth2(undefined)}
                    target={isString(r.external_link) ? '_blank' : undefined}
                    rel={isString(r.external_link) ? 'noopener noreferrer' : undefined}
                    to={r.external_link || getDepth2Route(r.route_code)}>
                    {r.name}
                    {isString(r.external_link) && <OpenInNew sx={{ fontSize: '0.85rem' }} />}
                  </Depth2Item>
                ))}
              </Stack>

              {navState.depth2 && !isEmpty(navState.depth2.children) && (
                <>
                  {!isEmpty(navState.depth2.children) && <Depth2to3Divider orientation="vertical" flexItem />}

                  <Stack spacing={1.5}>
                    {visibleChildren(navState.depth2).map((r) => (
                      <Depth3Item
                        className={r.id === navState.depth3?.id ? 'active' : ''}
                        key={r.id}
                        onClick={resetDepths}
                        onMouseEnter={() => setDepth3(r)}
                        onMouseLeave={() => setDepth3(undefined)}
                        target={isString(r.external_link) ? '_blank' : undefined}
                        rel={isString(r.external_link) ? 'noopener noreferrer' : undefined}
                        to={r.external_link || getDepth3Route(r?.route_code)}>
                        {r.name}
                        {isString(r.external_link) && <OpenInNew sx={{ fontSize: '0.85rem' }} />}
                      </Depth3Item>
                    ))}
                  </Stack>
                </>
              )}
            </Stack>
          </NavInnerContainer>
        </NavOuterContainer>
      )}
      {shouldShowTitleBanner ? (
        <>
          <BreadCrumbContainer>
            <BreadCrumbInner>
              <Stack
                direction="row"
                spacing={0.5}
                sx={{
                  alignItems: 'center',
                }}>
                {getBreadCrumbs(currentSiteMapDepth).map(({ name, route }, index) => (
                  <Fragment key={index}>
                    {index > 0 && <ArrowForwardIos sx={{ fontSize: '0.75rem', color: 'rgba(237,94,189,0.6)' }} />}
                    <Link to={route} children={name} />
                  </Fragment>
                ))}
              </Stack>
              <Typography variant="h1" sx={{ fontSize: '1.625rem', fontWeight: 700, color: '#ededde' }}>
                {title}
              </Typography>
            </BreadCrumbInner>
          </BreadCrumbContainer>
          {/* Spacer for fixed header */}
          <Box sx={{ height: `calc(${HeaderHeight} + ${BreadCrumbHeight})` }} />
        </>
      ) : (
        <Box sx={{ height: HeaderHeight }} />
      )}
    </Box>
  )
}

const ResponsivePaddingDefinition = ({ theme }: MUIStyledCommonProps) => ({
  paddingRight: theme!.spacing(16),
  paddingLeft: theme!.spacing(16),

  [theme!.breakpoints.down('lg')]: {
    paddingRight: theme!.spacing(4),
    paddingLeft: theme!.spacing(4),
  },
  [theme!.breakpoints.down('sm')]: {
    paddingRight: theme!.spacing(2),
    paddingLeft: theme!.spacing(2),
  },
})

const HeaderContainer = styled('header')(({ theme }) => ({
  position: 'fixed',
  width: '100%',
  height: HeaderHeight,
  backgroundColor: 'rgba(18, 9, 30, 0.85)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  borderBottom: '1px solid rgba(237, 94, 189, 0.2)',
  color: theme.palette.text.primary,

  fontWeight: 500,

  zIndex: theme.zIndex.appBar,
  transition: 'background-color 0.3s ease-in-out',
  '& .header-title-text': {
    opacity: 1,
    transition: 'opacity 0.2s ease',
  },
  '&:hover .header-title-text': {
    opacity: 1,
  },
}))

const HeaderInner = styled('div')(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr) auto',
  alignItems: 'center',
  columnGap: theme.spacing(2),
  width: '100%',
  height: '100%',
  maxWidth: MaxContentWidth,
  marginInline: 'auto',
  paddingRight: theme.spacing(2),
  paddingLeft: theme.spacing(2),
  whiteSpace: 'nowrap',
}))

const NavButton = styled(Button)<{ isActive?: boolean }>(({ theme, isActive }) => ({
  color: isActive ? theme.palette.primary.main : theme.palette.text.primary,
  minWidth: 0,
  paddingInline: theme.spacing(0.75),
  textTransform: 'none',
  fontSize: '0.75rem',
  fontWeight: isActive ? 700 : 400,
  whiteSpace: 'nowrap',
  transition: 'color 0.2s ease',
  '&:hover': { color: theme.palette.primary.main, backgroundColor: 'transparent' },
}))

const NavSideElementContainer = styled(Stack)({
  flexDirection: 'row',
  alignItems: 'center',
})

const NavOuterContainer = styled(Stack)(({ theme }) => ({
  width: '100vw',

  position: 'fixed',
  left: 0,
  top: HeaderHeight,

  zIndex: theme.zIndex.appBar + 1,

  backgroundColor: 'rgba(18, 9, 30, 0.95)',
  boxShadow: '0 5px 20px rgba(0, 0, 0, 0.4)',
  backdropFilter: 'blur(12px)',

  WebkitBackdropFilter: 'blur(12px)',
  borderBottom: '1px solid rgba(237, 94, 189, 0.2)',
}))

const NavInnerContainer = styled(Stack)(({ theme }) => ({
  width: '100%',
  maxWidth: MaxContentWidth,
  marginInline: 'auto',
  minHeight: '10rem',
  overflowY: 'auto',
  gap: '1rem',

  paddingTop: '1.5rem',
  paddingBottom: '2rem',

  ...ResponsivePaddingDefinition({ theme }),
}))

const Depth1to2Divider = styled(Divider)(({ theme }) => ({
  width: '3rem',
  borderBottom: `4px solid ${theme.palette.highlight.main}`,
}))

const Depth2Item = styled(Link)(({ theme }) => ({
  color: theme.palette.text.primary,
  fontWeight: 300,
  textDecoration: 'none',
  width: 'fit-content',
  borderBottom: '2px solid transparent',

  '&.active': {
    fontWeight: 700,
    borderBottom: `2px solid ${theme.palette.primary.main}`,
    color: theme.palette.primary.main,
  },
  '&:hover': {
    color: theme.palette.primary.main,
  },
}))

const Depth2to3Divider = styled(Divider)({ borderColor: 'rgba(237, 94, 189, 0.3)' })

const Depth3Item = styled(Depth2Item)({ fontSize: '0.75rem' })

const BreadCrumbContainer = styled(Stack)(({ theme }) => ({
  position: 'fixed',

  top: HeaderHeight,
  width: '100%',
  height: BreadCrumbHeight,
  background: 'rgba(18, 9, 30, 0.8)',
  boxShadow: '0 1px 10px rgba(0, 0, 0, 0.3)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  borderBottom: '1px solid rgba(237, 94, 189, 0.15)',
  zIndex: theme.zIndex.appBar - 1,
}))

const BreadCrumbInner = styled(Stack)(({ theme }) => ({
  width: '100%',
  height: '100%',
  maxWidth: MaxContentWidth,
  marginInline: 'auto',
  gap: '0.25rem',
  justifyContent: 'center',
  alignItems: 'flex-start',

  ...ResponsivePaddingDefinition({ theme }),

  '& a': {
    color: theme.palette.highlight.main,
    fontWeight: 300,
    fontSize: '0.75rem',
    textDecoration: 'none',

    '&:hover': {
      textDecoration: 'underline',
    },
  },
}))
