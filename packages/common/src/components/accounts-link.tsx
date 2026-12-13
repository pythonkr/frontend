import { Link } from '@mui/material'
import type { FC } from 'react'

import { useCommonContext } from '@frontend/common/hooks/useCommonContext'

const ACCOUNTS_LABEL = 'accounts.pycon.kr'

/** 계정 관리 사이트 링크. 도메인 설정이 없으면 글자만 보인다. */
export const AccountsLink: FC = () => {
  const { accountsDomain } = useCommonContext()
  if (!accountsDomain) return <>{ACCOUNTS_LABEL}</>
  return (
    <Link href={accountsDomain} target="_blank" rel="noopener noreferrer">
      {ACCOUNTS_LABEL}
    </Link>
  )
}
