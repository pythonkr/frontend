import type { FC, PropsWithChildren } from 'react'
import { Link } from 'react-router'

const EXTERNAL_PROTOCOLS = ['http://', 'https://', 'mailto:', 'tel:']

export const LinkHandler: FC<PropsWithChildren<{ href: string }>> = ({ href, children, ...props }) => {
  // If the href starts with "http" or "https", it's an external link
  if (EXTERNAL_PROTOCOLS.some((protocol) => href.startsWith(protocol)))
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    )

  return (
    <Link to={href} {...props}>
      {children}
    </Link>
  )
}
