import { Divider, Typography, useMediaQuery, useTheme } from '@mui/material'
import type { FC } from 'react'

/** 제목 배너가 보이지 않는 모바일에서 본문 위에 페이지 제목을 보여준다. */
export const MobilePageTitle: FC<{ title: string }> = ({ title }) => {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  if (!isMobile) return null

  return (
    <>
      <Typography variant="h4" sx={{ alignSelf: 'flex-start', fontWeight: 700 }}>
        {title}
      </Typography>
      <Divider flexItem />
    </>
  )
}
