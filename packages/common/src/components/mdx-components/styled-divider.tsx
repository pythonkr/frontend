import { Divider, styled } from '@mui/material'

// sx로 넘긴 borderColor가 있으면 그쪽이 우선한다
export const StyledDivider = styled(Divider)(({ theme }) => ({ borderColor: theme.palette.primary.dark }))
