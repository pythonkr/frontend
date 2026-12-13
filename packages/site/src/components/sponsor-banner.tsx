import { Badge, CircularProgress, Divider, Stack, Tooltip, Typography, alpha, darken, styled } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { Link } from 'react-router'

import { isHexColor } from '@frontend/common/utils'
import { useAppContext } from '@frontend/site/contexts/app-context'

const LogoHeight: React.CSSProperties['height'] = '8rem'
const LogoWidth: React.CSSProperties['width'] = '15rem'
const LogoContainerHeight: React.CSSProperties['height'] = `calc(${LogoHeight} + 2rem)`
const LogoContainerWidth: React.CSSProperties['width'] = `calc(${LogoWidth} + 4rem)`

const SponsorContainer = styled(Stack)({
  width: '100%',
  alignItems: 'center',
  justifyContent: 'center',
})

const SponsorSection = styled(Stack)({
  margin: '8rem 8rem 4rem 8rem',
  width: '100%',
  maxWidth: '1300px',
})

const SponsorStack = styled(Stack)({
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '0 1rem',
  gap: '4rem',
})

const LogoImageEqualWidthContainer = styled(Stack, { shouldForwardProp: (prop) => prop !== 'tinted' })<{ tinted: boolean }>(({ theme, tinted }) => ({
  position: 'relative',
  alignItems: 'center',
  justifyContent: 'center',
  alignContent: 'stretch',
  height: LogoContainerHeight,
  maxHeight: LogoContainerHeight,
  minWidth: LogoContainerWidth,
  maxWidth: LogoContainerWidth,
  border: `1px solid ${theme.palette.primary.light}`,
  borderRadius: '0.5rem',
  ...(tinted && { backgroundColor: alpha(theme.palette.primary.light, 0.66) }),

  transition: 'all 0.3s ease-in-out',

  '&:hover': {
    ...(tinted && { backgroundColor: `color-mix(in srgb, ${alpha(theme.palette.primary.light, 1)}, #fff)` }),
    borderColor: theme.palette.primary.dark,
    boxShadow: theme.shadows[3],
  },
}))

const LogoImageContainer = styled(Stack)({
  width: 'auto',
  height: 'auto',
  minHeight: LogoHeight,
  maxWidth: LogoWidth,
  maxHeight: LogoHeight,
  objectFit: 'contain',
  alignItems: 'center',
  justifyContent: 'center',
  margin: '4rem 8rem',
})

const LogoImage = styled('img')({
  width: 'auto',
  height: 'auto',
  minHeight: LogoHeight,
  maxWidth: LogoWidth,
  maxHeight: LogoHeight,
  objectFit: 'contain',
})

const LogoBadgeContainer = styled(Stack)({
  position: 'absolute',
  width: 'auto',
  height: 'auto',
  top: '0.5rem',
  right: '-0.5rem',
  flexDirection: 'column',
  alignItems: 'flex-end',
  justifyContent: 'center',
  gap: '0.25rem',
})

const LogoBadge = styled(Badge, { shouldForwardProp: (prop) => prop !== 'tagColor' })<{ tagColor?: string | null }>(({ theme, tagColor }) => {
  const backgroundColor = isHexColor(tagColor) ? tagColor : theme.palette.primary.main
  const foldColor = isHexColor(tagColor) ? darken(tagColor, 0.3) : theme.palette.primary.dark

  return {
    alignItems: 'flex-end',

    '& .MuiBadge-badge': {
      position: 'relative',
      borderRadius: '0.25rem',
      padding: '0 0.5rem',
      backgroundColor,
      color: theme.palette.getContrastText(backgroundColor),
      borderEndEndRadius: '0',
      transform: 'none',

      '&:after': {
        content: '""',
        position: 'absolute',
        bottom: '-8px',
        right: '-0.1px',
        width: 0,
        height: 0,
        border: 'solid 4px',
        borderColor: `${foldColor} transparent transparent ${foldColor}`,
      },
    },
  }
})

type SponsorBannerProps = {
  /** 로고 타일에 primary.light 배경을 깐다. */
  tintedTiles: boolean
  /** 태그에 지정된 색을 배지에 입힌다. */
  coloredTags: boolean
  /** 보여줄 후원사가 없으면 섹션 전체를 숨긴다. */
  hideWhenEmpty: boolean
}

export const SponsorBanner: React.FC<SponsorBannerProps> = ErrorBoundary.with(
  {
    fallback: (
      <Typography variant="h6" color="error">
        후원사 정보를 불러오는 중 문제가 발생했습니다,
        <br />
        잠시 후 다시 시도해 주세요.
      </Typography>
    ),
  },
  Suspense.with({ fallback: <CircularProgress /> }, ({ tintedTiles, coloredTags, hideWhenEmpty }: SponsorBannerProps) => {
    const { sponsorTiers, language } = useAppContext()
    if (!sponsorTiers) return <CircularProgress />

    const textSx = { textAlign: 'center', fontWeight: 'bold' } as const

    const titleStr = language === 'ko' ? '후원사 목록' : 'Sponsor List'

    const visibleSponsorTiers = sponsorTiers.filter((t) => t.sponsors.length)
    if (hideWhenEmpty && !visibleSponsorTiers.length) return null

    return (
      <SponsorContainer>
        <SponsorSection aria-label="후원사 섹션">
          <Typography variant="h4" sx={textSx} children={titleStr} area-level={4} />
          <Stack spacing={4} sx={{ my: 4 }} aria-label="후원사 목록 그리드">
            {visibleSponsorTiers.map((sponsorTier, i, a) => (
              <Stack spacing={6} key={sponsorTier.id} aria-label={`후원사 티어: ${sponsorTier.name}`}>
                <Typography variant="h5" key={sponsorTier.id} sx={textSx} children={sponsorTier.name} area-level={5} />
                <SponsorStack>
                  {sponsorTier.sponsors.map((sponsor) => {
                    const sponsorName = sponsor.name.replace(/\\n/g, '\n')
                    const sponsorNameContent = <Typography variant="body1" children={sponsorName} sx={{ ...textSx, whiteSpace: 'pre-wrap' }} />
                    return (
                      <Link to={`/sponsors/${sponsor.id}`} key={sponsor.id} style={{ textDecoration: 'none' }}>
                        <Tooltip title={sponsorNameContent} arrow placement="top">
                          <LogoImageEqualWidthContainer tinted={tintedTiles}>
                            <LogoBadgeContainer>
                              {sponsor.tags.map((tag) => (
                                <LogoBadge key={tag.id} badgeContent={tag.name} tagColor={coloredTags ? tag.color : undefined} />
                              ))}
                            </LogoBadgeContainer>
                            <LogoImageContainer>
                              <LogoImage src={sponsor.logo} alt={sponsor.name} loading="lazy" />
                            </LogoImageContainer>
                          </LogoImageEqualWidthContainer>
                        </Tooltip>
                      </Link>
                    )
                  })}
                </SponsorStack>
                {i !== a.length - 1 && <Divider sx={{ m: '2rem' }} />}
              </Stack>
            ))}
          </Stack>
        </SponsorSection>
      </SponsorContainer>
    )
  })
)
