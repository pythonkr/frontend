import { type AccordionProps, Backdrop, Button, CircularProgress, Divider, Stack, Typography } from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { enqueueSnackbar, type OptionsObject } from 'notistack'
import { type FC, type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { isArray } from 'remeda'

import { OneDetailsOpener, PrimaryStyledDetails } from '@frontend/common/components/mdx-components'
import { BackendAPIClientError, formatBackendErrorMessage } from '@frontend/shop/apis'
import {
  CustomerInfoFormDialog,
  OrderProductRelationOptionInput,
  PriceDisplay,
  SignInGuard,
  TicketInfoDisplay,
} from '@frontend/shop/components/common'
import { useCart, usePortOneCheckout, usePrepareCartOrderMutation, useRemoveItemFromCartMutation, useShopClient } from '@frontend/shop/hooks'
import { useShopTranslation } from '@frontend/shop/locales'
import type { CustomerInfo, OrderProductItem } from '@frontend/shop/schemas'

const CartItem: FC<
  Omit<AccordionProps, 'children'> & {
    cartProdRel: OrderProductItem
    removeItemFromCartFunc: (cartProductId: string) => void
    disabled?: boolean
  }
> = ({ cartProdRel, disabled, removeItemFromCartFunc, ...props }) => {
  const { t } = useShopTranslation()
  const { control } = useForm<Record<string, unknown>>()
  const cannotModifyOptionsStr = t('cart.cannotModifyOptions')
  const productPriceStr = t('cart.productPrice')
  const removeFromCartStr = t('cart.removeFromCart')

  return (
    <PrimaryStyledDetails
      {...props}
      summary={cartProdRel.product.name}
      actions={[
        <Button
          key="remove"
          variant="contained"
          color="secondary"
          onClick={() => removeItemFromCartFunc(cartProdRel.id)}
          disabled={disabled}
          children={removeFromCartStr}
        />,
      ]}>
      {cartProdRel.ticket_info && <TicketInfoDisplay ticketInfo={cartProdRel.ticket_info} />}
      <Stack spacing={2} sx={{ width: '100%' }}>
        {cartProdRel.options.map((optionRel) => (
          <OrderProductRelationOptionInput
            key={optionRel.product_option_group.id + (optionRel.product_option?.id || '')}
            optionRel={optionRel}
            disabled
            disabledReason={cannotModifyOptionsStr}
            control={control}
          />
        ))}
      </Stack>
      <br />
      <Divider />
      <br />
      <Typography variant="h6" sx={{ textAlign: 'end' }}>
        {productPriceStr}: <PriceDisplay price={cartProdRel.price + cartProdRel.donation_price} />
      </Typography>
    </PrimaryStyledDetails>
  )
}

/**
 * 로그인 사용자의 장바구니 상태를 보여주는 컴포넌트. 담긴 상품 목록·총 결제 금액·결제 버튼을 렌더하고,
 * 상품 삭제와 (고객 정보 입력 후) 결제 진행까지 처리한다. 비로그인 시에는 로그인 안내를 보여준다.
 * @example <Shop__Feature__CartStatus />
 */
export const CartStatus: FC = Suspense.with({ fallback: <CircularProgress /> }, () => {
  const { t } = useShopTranslation()
  const shopAPIClient = useShopClient()
  const cartOrderStartMutation = usePrepareCartOrderMutation(shopAPIClient)
  const removeItemFromCartMutation = useRemoveItemFromCartMutation(shopAPIClient)
  const [openDialog, setOpenDialog] = useState(false)

  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  const cartIsEmptyStr = t('cart.empty')
  const totalPriceStr = t('cart.totalPrice')
  const orderCartStr = t('cart.checkout')
  const succeededToRemoveItemFromCartStr = t('cart.removed')
  const errorWhileLoadingCartStr = t('cart.loadFailed')
  const cartDisabledStr = t('cart.unavailable')
  const errorWhilePreparingOrderStr = t('cart.prepareFailed')
  const failedToOrderStr = t('cart.paymentFailed')

  const removeItemFromCart = (cartProductId: string) =>
    removeItemFromCartMutation.mutate(
      { cartProductId },
      {
        onSuccess: () => addSnackbar(succeededToRemoveItemFromCartStr, 'success'),
        onError: (error) => addSnackbar(formatBackendErrorMessage(error, errorWhilePreparingOrderStr), 'error'),
      }
    )

  const { checkout, isPaying } = usePortOneCheckout(cartOrderStartMutation, {
    preparingFailed: errorWhilePreparingOrderStr,
    paymentFailed: failedToOrderStr,
  })
  const closeDialog = () => setOpenDialog(false)

  const onFormSubmit = (formData: CustomerInfo) => {
    closeDialog()
    checkout(formData)
  }

  const disabled = removeItemFromCartMutation.isPending || cartOrderStartMutation.isPending

  const WrappedShopCartList: FC = () => {
    const { data } = useCart(shopAPIClient)

    return !isArray(data.products) || data.products.length === 0 ? (
      <Typography variant="body1" color="error">
        {cartIsEmptyStr}
      </Typography>
    ) : (
      <>
        <Backdrop sx={(theme) => ({ zIndex: theme.zIndex.drawer + 1 })} open={isPaying} onClick={() => {}} />
        <CustomerInfoFormDialog open={openDialog} closeFunc={closeDialog} onSubmit={onFormSubmit} defaultValue={data.customer_info} />
        <Stack spacing={2}>
          <OneDetailsOpener>
            {data.products.map((prodRel) => (
              <CartItem key={prodRel.id} cartProdRel={prodRel} disabled={disabled} removeItemFromCartFunc={removeItemFromCart} />
            ))}
          </OneDetailsOpener>
        </Stack>
        <br />
        <Divider />
        <Typography variant="h6" sx={{ textAlign: 'end' }}>
          {totalPriceStr}: <PriceDisplay price={data.first_paid_price} />
        </Typography>
        <Button variant="contained" color="secondary" onClick={() => setOpenDialog(true)} disabled={disabled}>
          {orderCartStr}
        </Button>
      </>
    )
  }

  return (
    <SignInGuard>
      <ErrorBoundary
        fallback={({ error }) => (error instanceof BackendAPIClientError && error.isRouteDisabled() ? cartDisabledStr : errorWhileLoadingCartStr)}>
        <Suspense fallback={<CircularProgress />}>
          <WrappedShopCartList />
        </Suspense>
      </ErrorBoundary>
    </SignInGuard>
  )
})
