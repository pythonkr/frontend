import { Button, CircularProgress, Stack, Typography } from '@mui/material'
import { DateTime } from 'luxon'
import { type FC, useMemo } from 'react'
import { Link as RouterLink } from 'react-router'

import { EVENT_NAME } from '@apps/pyconkr-2026/consts'
import { MyTimetableGrid, type TimetablePlacement, TRACKS } from '@apps/pyconkr-2026/features/schedule/my-timetable-grid'
import { useMyScheduleQuery } from '@apps/pyconkr-2026/features/schedule/use-my-schedule'
import { useBackendClient, useSessionsQuery } from '@frontend/common/hooks/useAPI'
import { getSessionDetailUrl, KOREA_TIME_ZONE } from '@frontend/common/utils'
import { useShopClient, useUserStatus } from '@frontend/shop/hooks'
import { PageLayout } from '@frontend/site/components/page-layout'
import { useAppContext, usePageMeta } from '@frontend/site/contexts/app-context'

export const MyTimetablePage: FC = () => {
  const { language } = useAppContext()
  const isKo = language === 'ko'
  const backendClient = useBackendClient()
  const { data: user } = useUserStatus(useShopClient())
  const isAuthenticated = user?.meta.is_authenticated === true
  const { data: sessions } = useSessionsQuery(backendClient, { event: EVENT_NAME, types: '세션' })
  const eventId = sessions[0]?.presentation_type.event.id
  const { data: bookmarks, isLoading } = useMyScheduleQuery(backendClient, eventId, isAuthenticated)
  const placements = useMemo(() => {
    const selectedIds = new Set(bookmarks?.presentation_ids ?? [])
    return sessions.flatMap((session) =>
      selectedIds.has(session.id)
        ? (session.room_schedules.length === TRACKS.length ? session.room_schedules.slice(0, 1) : session.room_schedules).flatMap(
            (schedule): TimetablePlacement[] => {
              const track = TRACKS.find(({ roomOrder }) => roomOrder === schedule.room_order)
              const startMs = DateTime.fromISO(schedule.start_at, { zone: KOREA_TIME_ZONE }).toMillis()
              const endMs = DateTime.fromISO(schedule.end_at, { zone: KOREA_TIME_ZONE }).toMillis()
              if (!track || !Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) return []
              return [
                {
                  key: `${session.id}:${schedule.id}`,
                  trackKey: track.key,
                  startMs,
                  endMs,
                  title: session.title,
                  speakers: session.speakers.map(({ nickname }) => nickname).join(', ') || undefined,
                  href: getSessionDetailUrl(session),
                  trackSpan: session.room_schedules.length === TRACKS.length ? TRACKS.length : undefined,
                },
              ]
            }
          )
        : []
    )
  }, [bookmarks, sessions])

  usePageMeta(isKo ? '내 시간표' : 'My Schedule', { titleBanner: true, sponsorBanner: false })

  if (!isAuthenticated) {
    return (
      <PageLayout>
        <Stack
          spacing={2}
          sx={{
            alignItems: 'center',
            py: 6,
            textAlign: 'center',
          }}>
          <Typography
            variant="h5"
            children={isKo ? '로그인이 필요해요' : 'Sign in required'}
            sx={{
              fontWeight: 800,
            }}
          />
          <Typography
            children={isKo ? '나의 세션 시간표를 보려면 로그인해 주세요.' : 'Sign in to view your session schedule.'}
            sx={{
              color: 'text.secondary',
            }}
          />
          <Button component={RouterLink} to="/account/sign-in" variant="contained" children={isKo ? '로그인하기' : 'Sign in'} />
        </Stack>
      </PageLayout>
    )
  }

  if (isLoading) {
    return (
      <PageLayout>
        <Stack
          sx={{
            alignItems: 'center',
            py: 6,
          }}>
          <CircularProgress />
        </Stack>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <MyTimetableGrid placements={placements} />
    </PageLayout>
  )
}
