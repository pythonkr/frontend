import { Chip, Divider, lighten, Stack, styled, Typography } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import type { FC } from 'react'
import { useParams } from 'react-router'
import { isNonNullish } from 'remeda'

import { CenteredLoadingPage, ErrorFallback, MDXRenderer } from '@frontend/common/components'
import { useCommonContext } from '@frontend/common/hooks/useCommonContext'
import type { SponsorTierSchema } from '@frontend/common/schemas/backendAPI'
import { isHexColor } from '@frontend/common/utils'
import { DescriptionBox } from '@frontend/site/components/description-box'
import { PageLayout } from '@frontend/site/components/page-layout'
import { PageNotFound } from '@frontend/site/components/page-not-found'
import { useAppContext, usePageMeta } from '@frontend/site/contexts/app-context'

const LogoImageContainer = styled(Stack)(({ theme }) => ({
  width: '100%',
  height: '20rem',
  justifyContent: 'center',
  alignItems: 'center',

  // 어두운 테마에서도 로고가 잘 보이도록 테마 색을 흰색에 섞은 밝은 바탕을 쓴다(color-mix 미지원 브라우저도 고려해 JS에서 계산).
  backgroundColor: lighten(theme.palette.primary.light, 0.55),

  border: `1px solid ${theme.palette.primary.dark}`,
  borderRadius: '0.5rem',

  transition: 'all 0.3s ease-in-out',

  '&:hover': {
    backgroundColor: lighten(theme.palette.primary.light, 0.7),
    border: `1px solid ${theme.palette.primary.light}`,
    boxShadow: theme.shadows[3],
  },

  padding: theme.spacing(4, 0),
  marginBottom: theme.spacing(4),

  [theme.breakpoints.down('lg')]: {
    padding: theme.spacing(2, 0),
  },
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1, 0),
  },
}))

const LogoImage = styled('img')(({ theme }) => ({
  maxWidth: '20rem',
  height: 'auto',

  padding: theme.spacing(8, 0),

  [theme.breakpoints.down('lg')]: {
    padding: theme.spacing(4),
  },
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2),
  },
}))

export const SponsorDetailPage: FC = ErrorBoundary.with(
  { fallback: ErrorFallback },
  Suspense.with({ fallback: <CenteredLoadingPage /> }, () => {
    const { id } = useParams()
    const { language, sponsorTiers } = useAppContext()
    const { baseUrl, mdxComponents } = useCommonContext()
    const sponsors = sponsorTiers?.reduce((acc, tier) => [...acc, ...tier.sponsors], [] as SponsorTierSchema['sponsors'])
    const sponsor = sponsors?.find((s) => s.id === id)

    const title = language === 'ko' ? '후원사' : 'Sponsor'
    const descriptionFallback = language === 'ko' ? '해당 후원사의 설명은 준비 중이에요!' : "This sponsor's description is under preparation!"

    usePageMeta(`${title} - ${sponsor?.name || 'Detail'}`, { titleBanner: true, sponsorBanner: !isNonNullish(sponsor) })

    if (!id || !sponsorTiers) return <CenteredLoadingPage />
    if (!sponsor) return <PageNotFound />

    return (
      <PageLayout sx={{ maxWidth: '960px' }}>
        <LogoImageContainer>
          <LogoImage src={sponsor.logo} alt={sponsor.name} loading="lazy" />
        </LogoImageContainer>
        <Divider flexItem />
        <Typography
          variant="h4"
          sx={{
            fontWeight: '700',
            textAlign: 'start',
            width: '100%',
            p: 2,
          }}>
          {sponsor.name.replace(/\\n/g, '\n')}
          {sponsor.tags.length ? (
            <Stack direction="row" spacing={1} sx={{ width: '100%', mt: 1 }} aria-label="후원사 태그 목록">
              {sponsor.tags.map((tag) => (
                <Chip
                  key={tag.id}
                  size="small"
                  variant="outlined"
                  color="primary"
                  label={tag.name}
                  sx={isHexColor(tag.color) ? { color: tag.color, borderColor: tag.color } : undefined}
                />
              ))}
            </Stack>
          ) : null}
        </Typography>
        <Divider flexItem />
        <DescriptionBox>
          <MDXRenderer text={sponsor.description || descriptionFallback} format="md" baseUrl={baseUrl} mdxComponents={mdxComponents} />
        </DescriptionBox>
      </PageLayout>
    )
  })
)
