import { IconButton, styled } from '@mui/material'

// `as typeof IconButton`으로 styled가 잃어버린 polymorphic 타입(component/to)을 복원한다.
export const ColoredIconButton = styled(IconButton)(({ theme }) => ({
  color: theme.palette.primary.nonFocus,
  '&:hover': { color: theme.palette.primary.dark },
  '&:active': { color: theme.palette.primary.main },
  transition: 'color 0.4s ease, background-color 0.4s ease',
})) as typeof IconButton
