import { ShoppingCart } from '@mui/icons-material'
import { Badge, badgeClasses, styled } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import type { FC } from 'react'
import { Link as RouterLink } from 'react-router'

import { useCart, useShopClient } from '@frontend/shop/hooks'
import { ColoredIconButton } from '@frontend/site/components/colored-icon-button'

type CartBadgeButtonProps = { onClose?: () => void }

type InnerCartBadgeButtonPropType = CartBadgeButtonProps & {
  loading?: boolean
  count?: number
}

const InnerCartBadge = styled(Badge)({ [`& .${badgeClasses.badge}`]: { top: '-12px', right: '-3px' } })

const InnerCartBadgeButton: FC<InnerCartBadgeButtonPropType> = ({ loading, count, onClose }) => {
  if (!loading && (count === undefined || count <= 0)) return null

  return (
    <ColoredIconButton loading={loading} component={RouterLink} to="/store/cart" onClick={() => onClose?.()}>
      <ShoppingCart />
      {count !== undefined && count > 0 && <InnerCartBadge badgeContent={count} color="primary" overlap="circular" />}
    </ColoredIconButton>
  )
}

const CartBadgeButtonContent: FC<CartBadgeButtonProps> = (props) => {
  const shopAPIClient = useShopClient()
  const { data: cart } = useCart(shopAPIClient)
  return <InnerCartBadgeButton count={cart?.products?.length} loading={false} {...props} />
}

export const CartBadgeButton: FC<CartBadgeButtonProps> = (props) => (
  <ErrorBoundary fallback={<InnerCartBadgeButton {...props} />}>
    <Suspense fallback={<InnerCartBadgeButton loading {...props} />}>
      <CartBadgeButtonContent {...props} />
    </Suspense>
  </ErrorBoundary>
)
