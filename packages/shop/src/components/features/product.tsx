import { Add, Close } from '@mui/icons-material'
import {
  type AccordionProps,
  Box,
  Button,
  type ButtonProps,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  CircularProgress,
  Dialog,
  DialogContent,
  type DialogProps,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Stack,
  styled,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import type { TFunction } from 'i18next'
import { enqueueSnackbar, type OptionsObject } from 'notistack'
import { type FC, type FocusEventHandler, type PropsWithChildren, type ReactNode, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { type FieldErrors, useForm, type UseFormRegister } from 'react-hook-form'
import { Trans } from 'react-i18next'
import { useNavigate } from 'react-router'
import { isEmpty, isNullish, isNumber, isString } from 'remeda'

import { FallbackImage, MDXRenderer } from '@frontend/common/components'
import { OneDetailsOpener, PrimaryStyledDetails } from '@frontend/common/components/mdx-components'
import { useCommonContext } from '@frontend/common/hooks/useCommonContext'
import { formatBackendErrorMessage } from '@frontend/shop/apis'
import { CustomerInfoFormDialog, OptionGroupInput, PriceDisplay, SignInGuard } from '@frontend/shop/components/common'
import { useAddItemToCartMutation, usePortOneCheckout, usePrepareOneItemOrderMutation, useProducts, useShopClient } from '@frontend/shop/hooks'
import { useShopTranslation } from '@frontend/shop/locales'
import type { CartItemAppendRequest, CustomerInfo, OptionGroup, Product, TicketInfoRequest } from '@frontend/shop/schemas'
import {
  getCannotAddMoreOptionGroupReason,
  getOptionGroupNotOrderableReason,
  getTicketFieldLabels,
  isOptionGroupSoldOut,
  isOptionSoldOut,
  isTicketFormFieldKey,
  PHONE_REGEX,
  TICKET_FORM_FIELD,
} from '@frontend/shop/utils'

const getTicketInfoPayload = (product: Product, formValue: { [key: string]: string }): TicketInfoRequest | undefined => {
  if (!product.is_ticket) return undefined
  const ticketInfo: TicketInfoRequest = {
    name: formValue[TICKET_FORM_FIELD.name] ?? '',
    phone: formValue[TICKET_FORM_FIELD.phone] ?? '',
    email: formValue[TICKET_FORM_FIELD.email] ?? '',
    organization: formValue[TICKET_FORM_FIELD.organization] ?? '',
  }
  const contributionMessage = formValue[TICKET_FORM_FIELD.contribution_message]
  if (product.donation_allowed && contributionMessage) ticketInfo.contribution_message = contributionMessage
  return ticketInfo
}

// 티켓 즉시구매 시 고객정보 다이얼로그 prefill용.
const ticketInfoToCustomerInfo = (ticketInfo?: TicketInfoRequest): CustomerInfo | null =>
  ticketInfo ? { name: ticketInfo.name, phone: ticketInfo.phone, email: ticketInfo.email, organization: ticketInfo.organization || null } : null

// 참가자 정보 필드(name/email/phone)의 검증 오류를 사용자에게 보여줄 메시지로 변환한다.
const getTicketFieldErrorMessage = (t: TFunction<'shop'>, errors: FieldErrors<Record<string, string>>, fieldName: string): string | undefined => {
  const error = errors[fieldName]
  if (!error) return undefined
  switch (fieldName) {
    case TICKET_FORM_FIELD.name:
      return t('product.ticketForm.nameRequired')
    case TICKET_FORM_FIELD.email:
      return t('product.ticketForm.emailRequired')
    case TICKET_FORM_FIELD.phone:
      return error.type === 'pattern' ? t('product.ticketForm.phoneInvalid') : t('product.ticketForm.phoneRequired')
    default:
      return undefined
  }
}

const TicketInfoFormSection: FC<{
  product: Product
  register: UseFormRegister<Record<string, string>>
  errors: FieldErrors<Record<string, string>>
  disabled?: boolean
}> = ({ product, register, errors, disabled }) => {
  const { t } = useShopTranslation()
  const labels = getTicketFieldLabels(t)
  const helpStr = t('product.ticketForm.help')
  const nameLabel = t('product.ticketForm.name')
  const emailLabel = t('product.ticketForm.email')
  const phoneLabel = t('product.ticketForm.phone')
  const contributionLabel = t('product.ticketForm.contribution')
  const phoneTitle = t('product.ticketForm.phoneInvalid')

  const { ref: nameRef, ...nameRest } = register(TICKET_FORM_FIELD.name, { required: true })
  const { ref: phoneRef, ...phoneRest } = register(TICKET_FORM_FIELD.phone, { required: true, pattern: PHONE_REGEX })
  const { ref: emailRef, ...emailRest } = register(TICKET_FORM_FIELD.email, { required: true })
  const { ref: orgRef, ...orgRest } = register(TICKET_FORM_FIELD.organization)
  const { ref: contributionRef, ...contributionRest } = register(TICKET_FORM_FIELD.contribution_message)

  const nameError = getTicketFieldErrorMessage(t, errors, TICKET_FORM_FIELD.name)
  const emailError = getTicketFieldErrorMessage(t, errors, TICKET_FORM_FIELD.email)
  const phoneError = getTicketFieldErrorMessage(t, errors, TICKET_FORM_FIELD.phone)

  return (
    <Stack spacing={2}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
        {labels.title}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: 'text.secondary',
        }}>
        {helpStr}
      </Typography>
      <TextField
        inputRef={nameRef}
        {...nameRest}
        label={nameLabel}
        disabled={disabled}
        required
        fullWidth
        error={!!nameError}
        helperText={nameError}
      />
      <TextField inputRef={orgRef} {...orgRest} label={labels.organization} disabled={disabled} fullWidth />
      <TextField
        inputRef={emailRef}
        {...emailRest}
        label={emailLabel}
        type="email"
        disabled={disabled}
        required
        fullWidth
        error={!!emailError}
        helperText={emailError}
      />
      <TextField
        inputRef={phoneRef}
        {...phoneRest}
        label={phoneLabel}
        disabled={disabled}
        required
        fullWidth
        error={!!phoneError}
        helperText={phoneError}
        slotProps={{ htmlInput: { pattern: PHONE_REGEX.source, title: phoneTitle } }}
      />
      {product.donation_allowed && (
        <TextField inputRef={contributionRef} {...contributionRest} label={contributionLabel} disabled={disabled} fullWidth multiline minRows={2} />
      )}
      <Divider />
    </Stack>
  )
}

const getCartAppendRequestPayload = (
  product: Product,
  formValue: { [key: string]: string },
  instanceToGroup: Map<string, string>
): CartItemAppendRequest => {
  let donation_price = formValue.donation_price ? parseInt(formValue.donation_price) : 0
  if (isNaN(donation_price)) donation_price = 0

  const options = Object.entries(formValue)
    .filter(([key]) => key !== 'donation_price' && !isTicketFormFieldKey(key))
    .map(([key, value]) => {
      // 필수 그룹은 key=groupId, 선택 그룹 인스턴스는 key=instanceId → groupId 룩업
      const groupId = instanceToGroup.get(key) ?? key
      const optionGroup = product.option_groups.find((group) => group.id === groupId)
      if (!optionGroup) throw new Error(`Option group ${groupId} not found`)

      // 빈 값은 "선택해주세요"(미선택) 상태 — product_option 을 null 로 보낸다.
      const product_option = optionGroup.is_custom_response ? null : value || null
      const custom_response = optionGroup.is_custom_response ? value : null
      return { product_option_group: groupId, product_option, custom_response }
    })

  const ticket_info = getTicketInfoPayload(product, formValue)
  return {
    product: product.id,
    options,
    ...(product.donation_allowed ? { donation_price } : {}),
    ...(ticket_info ? { ticket_info } : {}),
  }
}

// placeholder_mode 가 hidden 이 아니면 "선택해주세요"(빈 값)를 기본 선택으로 둔다.
// hidden 이면 품절되지 않은 첫 옵션을 선택 — 품절 옵션이 기본값으로 잡혀 그대로 주문되는 것을 막는다.
const getOptionGroupDefaultValue = (group: OptionGroup, reason: string | null): string =>
  reason || group.placeholder_mode !== 'hidden' ? '' : (group.options.find((o) => !isOptionSoldOut(o))?.id ?? '')

const getProductNotPurchasableReason = (t: TFunction<'shop'>, product: Product): string | null => {
  // 상품이 구매 가능 기간 내에 있고, 상품이 매진되지 않았으며, 매진된 상품 옵션 재고가 없으면 true
  const now = new Date()
  const orderableStartsAt = new Date(product.orderable_starts_at)
  const orderableEndsAt = new Date(product.orderable_ends_at)
  if (orderableStartsAt > now) return t('product.notPurchasable.notYet', { startsAt: orderableStartsAt.toLocaleString() })
  if (orderableEndsAt < now) return t('product.notPurchasable.ended')

  if (isNumber(product.leftover_stock) && product.leftover_stock <= 0) return t('product.notPurchasable.soldOut')
  // 필수 그룹이 전부 품절일 때만 상품 자체를 막는다. 선택 그룹 품절은 그 그룹만 못 고르면 되므로 구매를 막지 않는다.
  if (product.option_groups.some((og) => og.min_quantity_per_product >= 1 && isOptionGroupSoldOut(og)))
    return t('product.notPurchasable.requiredOptionSoldOut')

  return null
}

const NotPurchasable: FC<PropsWithChildren> = ({ children }) => {
  return (
    <Typography variant="body1" color="error" sx={{ width: '100%', textAlign: 'center', mt: '2rem', mb: '1rem' }}>
      {children}
    </Typography>
  )
}

type ProductItemPropType = {
  disabled?: boolean
  product: Product
  onAddToCartSuccess?: () => void
  startPurchaseProcess: (oneItemOrderData: CartItemAppendRequest) => void
}

/**
 * 상품 가격과 옵션 가격을 합산하여 상품의 총 가격이 0인지 확인합니다.
 * @param p 상품 객체
 * @returns 상품의 가격이 0 이하인 경우 true, 그렇지 않으면 false
 */
const isZeroPriceProduct = (p: Product): boolean => {
  return p.price + p.option_groups.reduce((sum, group) => sum + group.options.reduce((s, o) => s + (o.additional_price || 0), 0), 0) === 0
}

const ProductItem: FC<ProductItemPropType> = ({ disabled: rootDisabled, product, startPurchaseProcess, onAddToCartSuccess }) => {
  const { t } = useShopTranslation()
  const navigate = useNavigate()
  const [, forceRender] = useReducer((x) => x + 1, 0)
  const [helperText, setHelperText] = useState<string | undefined>(undefined)
  const { baseUrl, mdxComponents } = useCommonContext()
  const { handleSubmit, subscribe, control, getValues, register, unregister, formState } = useForm<Record<string, string>>({ mode: 'all' })
  // 선택(min=0) 그룹의 동적 인스턴스. 각 인스턴스 id가 form field name으로 쓰임 — `${groupId}__${counter}` 형태.
  const [optionalInstances, setOptionalInstances] = useState<{ id: string; groupId: string }[]>([])
  const instanceCounterRef = useRef(0)
  const instanceToGroup = useMemo(() => new Map(optionalInstances.map((i) => [i.id, i.groupId])), [optionalInstances])
  const shopAPIClient = useShopClient()
  const addItemToCartMutation = useAddItemToCartMutation(shopAPIClient)
  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  useEffect(() => {
    const callback = subscribe({
      formState: { values: true },
      callback: forceRender,
    })

    return () => callback()
  }, [subscribe])

  const requiresSignInStr = t('product.requiresSignIn')
  const addOptionGroupLabel = (name: string) => t('product.addOptionGroup', { name })
  const removeOptionGroupAriaLabel = t('product.removeOption')
  const addToCartStr = t('product.addToCart')
  const orderOneItemStr = t('product.buyNow')
  const orderPriceStr = t('product.price')
  const succeededToAddOneItemToCartStr = t('product.addedToCart')
  const failedToAddOneItemToCartStr = t('product.addToCartFailed')
  const gotoCartPageStr = t('product.goToCart')
  const cannotAddToCartZeroPriceProductStr = t('product.zeroPriceCannotAddToCart')
  const cannotPurchaseZeroPriceProductStr = t('product.zeroPriceCannotPurchase')
  const pleaseFillRequiredStr = t('product.fillRequired')
  const donationLabelStr = t('product.donation.label')
  const thankYouForDonationStr = t('product.donation.thanks')
  const pleaseEnterDonationAmountStr = t('product.donation.guide')
  // i18next는 null을 ''로 넣으므로 기존처럼 'null'이 보이게 String()으로 넘긴다.
  const errDonationPriceShouldBetweenMinAndMaxStr = t('product.donation.outOfRange', {
    min: String(product.donation_min_price),
    max: String(product.donation_max_price),
  })
  const errDonationPriceIsNotNumberStr = t('product.donation.notNumber')
  const possibleDonationAmountStr = (
    <Trans
      t={t}
      i18nKey="product.donation.possibleRange"
      components={{
        min: <PriceDisplay price={product.donation_min_price || 0} />,
        max: <PriceDisplay price={product.donation_max_price || 0} />,
      }}
    />
  )

  const disabled = rootDisabled || addItemToCartMutation.isPending

  const notPurchasableReason = getProductNotPurchasableReason(t, product)
  const groupNotOrderableReasons = product.option_groups.map((group) => ({
    group,
    reason: getOptionGroupNotOrderableReason(t, product, group),
  }))
  const requiredGroupsData = groupNotOrderableReasons.filter(({ group }) => group.min_quantity_per_product >= 1)
  const optionalGroupsData = groupNotOrderableReasons.filter(({ group }) => group.min_quantity_per_product === 0)
  // 필수 그룹(min_quantity_per_product > 0)이 비-orderable이면 주문 자체 불가 — 백엔드도 거절.
  const disabledRequiredGroupReason = requiredGroupsData.find((g) => g.reason)?.reason ?? null

  const addInstance = (groupId: string) => {
    const id = `${groupId}__${instanceCounterRef.current++}`
    setOptionalInstances((prev) => [...prev, { id, groupId }])
  }
  const removeInstance = (id: string) => {
    unregister(id)
    setOptionalInstances((prev) => prev.filter((i) => i.id !== id))
  }
  const actionButtonProps: ButtonProps = {
    variant: 'contained',
    color: 'secondary',
    disabled: disabled || isString(helperText) || !formState.isValid || !!disabledRequiredGroupReason,
  }

  const validateDonationPrice: FocusEventHandler<HTMLInputElement | HTMLTextAreaElement> = (e) => {
    const value = e.target.value || '0'

    if (!/^[0-9]*$/.test(value)) {
      setHelperText(errDonationPriceIsNotNumberStr)
      return
    }

    const parsedValue = parseInt(value)
    if (parsedValue < (product.donation_min_price || 0) || parsedValue > (product.donation_max_price || 0)) {
      setHelperText(errDonationPriceShouldBetweenMinAndMaxStr)
      return
    }
    setHelperText(undefined)
  }
  const getTotalProductPrice = (formData: Record<string, unknown>): number => {
    let totalPrice = product.price

    // 필수 그룹: key = groupId / 선택 그룹 인스턴스: key = instanceId → groupId 룩업
    for (const [key, value] of Object.entries(formData)) {
      if (key === 'donation_price') continue
      const groupId = instanceToGroup.get(key) ?? key
      const group = product.option_groups.find((g) => g.id === groupId)
      if (!group || group.is_custom_response) continue
      const selectedOption = group.options.find((o) => o.id === value)
      if (selectedOption) totalPrice += selectedOption.additional_price || 0
    }

    if (product.donation_allowed) {
      const donation_price = parseInt(formData.donation_price as string) || 0
      if (!isNaN(donation_price)) totalPrice += donation_price
    }
    return totalPrice
  }

  const { ref: donationPriceRef, ...donationPriceInputProps } = register('donation_price', {
    onBlur: validateDonationPrice,
    pattern: /^[0-9]+$/,
    min: product.donation_min_price || 0,
    max: product.donation_max_price || 0,
  })

  const addItemToCart = () => {
    const formData = getCartAppendRequestPayload(product, getValues(), instanceToGroup)
    if (!isZeroPriceProduct(product) && getTotalProductPrice(getValues()) <= 0) {
      alert(cannotAddToCartZeroPriceProductStr)
      return
    }

    addItemToCartMutation.mutate(formData, {
      onSuccess: () => {
        addSnackbar(
          <Stack
            spacing={2}
            sx={{
              justifyContent: 'center',
              alignItems: 'center',
              width: '100%',
              flexGrow: 1,
            }}>
            <div>{succeededToAddOneItemToCartStr}</div>
            <Button
              variant="outlined"
              color="primary"
              onClick={() => void navigate('/store/cart')}
              children={gotoCartPageStr}
              sx={{ backgroundColor: 'white' }}
              fullWidth
            />
          </Stack>,
          'success'
        )
        onAddToCartSuccess?.()
      },
      onError: (error) => alert(formatBackendErrorMessage(error, failedToAddOneItemToCartStr)),
    })
  }
  const onOrderOneItemButtonClick = () => {
    const formData = getCartAppendRequestPayload(product, getValues(), instanceToGroup)
    if (!isZeroPriceProduct(product) && getTotalProductPrice(getValues()) <= 0) {
      alert(cannotPurchaseZeroPriceProductStr)
      return
    }

    startPurchaseProcess(formData)
  }

  // 입력란 아래에 표시되는 개별 오류와 별개로, 버튼 위에 모아 보여줄 검증 오류 메시지.
  const ticketValidationMessages = product.is_ticket
    ? [TICKET_FORM_FIELD.name, TICKET_FORM_FIELD.email, TICKET_FORM_FIELD.phone]
        .map((field) => getTicketFieldErrorMessage(t, formState.errors, field))
        .filter((message): message is string => !!message)
    : []
  const validationMessages = [...(helperText ? [helperText] : []), ...ticketValidationMessages]
  // 구체적 오류가 없더라도 필수 입력이 비어 폼이 무효한 경우(사용자가 한 번이라도 입력을 건드린 뒤)엔 안내 메시지를 보여준다.
  const summaryMessages = validationMessages.length > 0 ? validationMessages : !formState.isValid && formState.isDirty ? [pleaseFillRequiredStr] : []

  return (
    <>
      <MDXRenderer text={product.description || ''} format="mdx" baseUrl={baseUrl} mdxComponents={mdxComponents} />
      <br />
      <Divider />
      {isNullish(notPurchasableReason) ? (
        <>
          <br />
          <form onSubmit={(e) => void handleSubmit(() => {})(e)}>
            <Stack spacing={2}>
              {product.donation_allowed && (
                <>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    {thankYouForDonationStr}
                    <br />
                    {pleaseEnterDonationAmountStr}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }} children={possibleDonationAmountStr} />
                  <TextField
                    inputRef={donationPriceRef}
                    {...donationPriceInputProps}
                    label={donationLabelStr}
                    defaultValue={product.donation_min_price || 0}
                    fullWidth
                    type="number"
                    error={!!helperText}
                    helperText={helperText}
                  />
                  {(product.is_ticket || product.option_groups.length > 0) && (
                    <>
                      <Divider />
                      <br />
                    </>
                  )}
                </>
              )}
              {product.is_ticket && <TicketInfoFormSection product={product} register={register} errors={formState.errors} disabled={disabled} />}
              {requiredGroupsData.map(({ group, reason }) => (
                <OptionGroupInput
                  key={group.id}
                  optionGroup={group}
                  options={group.options}
                  defaultValue={getOptionGroupDefaultValue(group, reason)}
                  disabled={disabled || !!reason}
                  disabledReason={reason ?? undefined}
                  control={control}
                />
              ))}
              {requiredGroupsData.length > 0 && optionalGroupsData.length > 0 && <Divider />}
              {optionalGroupsData.map(({ group, reason }) => {
                const groupInstances = optionalInstances.filter((i) => i.groupId === group.id)
                const cannotAddReason = getCannotAddMoreOptionGroupReason(t, group, groupInstances.length)
                const addDisabled = disabled || !!reason || !!cannotAddReason
                // orderable 사유는 Tooltip으로, 한도 사유는 캡션으로 노출 (한도는 항상 보여야 함).
                return (
                  <Stack key={group.id} spacing={1}>
                    {groupInstances.map((instance) => (
                      <Stack
                        key={instance.id}
                        direction="row"
                        spacing={1}
                        sx={{
                          alignItems: 'center',
                        }}>
                        <Box sx={{ flexGrow: 1 }}>
                          <OptionGroupInput
                            optionGroup={{ ...group, id: instance.id }}
                            options={group.options}
                            defaultValue={getOptionGroupDefaultValue(group, reason)}
                            disabled={disabled || !!reason}
                            disabledReason={reason ?? undefined}
                            control={control}
                          />
                        </Box>
                        <IconButton onClick={() => removeInstance(instance.id)} disabled={disabled} aria-label={removeOptionGroupAriaLabel}>
                          <Close />
                        </IconButton>
                      </Stack>
                    ))}
                    <Tooltip title={reason ?? ''}>
                      <span>
                        <Button
                          variant="outlined"
                          color="primary"
                          startIcon={<Add />}
                          onClick={() => addInstance(group.id)}
                          disabled={addDisabled}
                          fullWidth>
                          {addOptionGroupLabel(group.name)}
                        </Button>
                      </span>
                    </Tooltip>
                    {cannotAddReason && !reason && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: 'text.secondary',
                          textAlign: 'center',
                        }}>
                        {cannotAddReason}
                      </Typography>
                    )}
                  </Stack>
                )
              })}
              <Divider />
              <br />
            </Stack>
          </form>
          <br />
          <Typography variant="h6" sx={{ textAlign: 'right' }}>
            {orderPriceStr}: <PriceDisplay price={getTotalProductPrice(getValues())} />
          </Typography>
        </>
      ) : (
        <NotPurchasable>{notPurchasableReason}</NotPurchasable>
      )}
      {isNullish(notPurchasableReason) && (
        <SignInGuard fallback={<NotPurchasable>{requiresSignInStr}</NotPurchasable>}>
          {disabledRequiredGroupReason && <NotPurchasable>{disabledRequiredGroupReason}</NotPurchasable>}
          {summaryMessages.length > 0 && (
            <Stack spacing={0.5} sx={{ mt: 2 }}>
              {summaryMessages.map((message, idx) => (
                <Typography key={idx} variant="body2" color="error" sx={{ textAlign: 'right', whiteSpace: 'pre-line' }}>
                  {message}
                </Typography>
              ))}
            </Stack>
          )}
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', mt: 2 }}>
            <Button {...actionButtonProps} onClick={addItemToCart} children={addToCartStr} />
            <Button {...actionButtonProps} onClick={onOrderOneItemButtonClick} children={orderOneItemStr} />
          </Stack>
        </SignInGuard>
      )}
    </>
  )
}

type FoldableProductItemPropType = Omit<AccordionProps, 'children'> & ProductItemPropType

const FoldableProductItem: FC<FoldableProductItemPropType> = ({ disabled, product, startPurchaseProcess, ...props }) => {
  const { t } = useShopTranslation()
  const notPurchasableReason = getProductNotPurchasableReason(t, product)
  const summary = notPurchasableReason ? (
    <Stack>
      <Typography variant="h5" sx={{ textDecoration: 'line-through', color: 'text.disabled' }}>
        {product.name}
      </Typography>
      <Typography variant="caption" color="error" sx={{ whiteSpace: 'pre-line' }}>
        {notPurchasableReason}
      </Typography>
    </Stack>
  ) : (
    product.name
  )
  return (
    <PrimaryStyledDetails {...props} summary={summary}>
      <ProductItem disabled={disabled} product={product} startPurchaseProcess={startPurchaseProcess} />
    </PrimaryStyledDetails>
  )
}

const CloseButton = styled(IconButton)(({ theme }) => ({
  position: 'absolute',
  right: theme.spacing(1),
  top: theme.spacing(1),
  color: theme.palette.grey[500],
}))

type DialogedProductItemPropType = Omit<DialogProps, 'children'> &
  Omit<ProductItemPropType, 'product'> & {
    product?: Product
  }

const DialogedProductItem: FC<DialogedProductItemPropType> = ({ disabled, product, startPurchaseProcess, ...props }) => {
  const { t } = useShopTranslation()
  const dialogTitle = t('product.detailsTitle')
  const onCloseClick = (props.onClose as () => void) || (() => {})
  return (
    <Dialog maxWidth="md" fullWidth {...props}>
      <DialogTitle>{dialogTitle}</DialogTitle>
      <CloseButton onClick={onCloseClick} children={<Close />} />
      <DialogContent>
        {product && (
          <ProductItem disabled={disabled} product={product} startPurchaseProcess={startPurchaseProcess} onAddToCartSuccess={onCloseClick} />
        )}
      </DialogContent>
    </Dialog>
  )
}

type ProductImageCardPropType = {
  product: Product
  disabled?: boolean
  showDetail: (product: Product) => void
}

const StyledProductImageCard = styled(Card)(({ theme }) => ({
  cursor: 'pointer',
  maxWidth: '300px',
  borderRadius: '0.5rem',
  border: `1px solid ${theme.palette.primary.light}`,
  transition: 'all 0.2s ease',

  '&:hover': {
    boxShadow: theme.shadows[3],
    borderColor: theme.palette.primary.main,
  },
}))

const ProductImageCard: FC<ProductImageCardPropType> = ({ product, disabled, showDetail }) => {
  const { t } = useShopTranslation()
  const showDetailStr = t('product.viewDetails')
  const notPurchasableReason = getProductNotPurchasableReason(t, product)
  return (
    <StyledProductImageCard onClick={() => showDetail(product)} elevation={0}>
      <CardMedia sx={{ height: '200px', objectFit: 'contain', borderRadius: '0 0 0.5rem 0.5rem' }}>
        <FallbackImage
          src={product.image || ''}
          alt="Product Image"
          loading="lazy"
          style={{ width: '100%', height: '100%', maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          errorFallback={<Box sx={{ width: '100%', height: '100%', flexGrow: 1, backgroundColor: '#bbb', borderRadius: '0 0 0.5rem 0.5rem' }} />}
        />
      </CardMedia>
      <CardContent sx={{ py: 1 }}>
        <Stack spacing={1}>
          <Stack
            spacing={0.5}
            sx={{
              alignItems: 'center',
            }}>
            <Typography
              variant="h6"
              sx={{ textAlign: 'center', ...(notPurchasableReason && { textDecoration: 'line-through', color: 'text.disabled' }) }}
              children={product.name}
            />
            {notPurchasableReason && (
              <Typography variant="caption" color="error" sx={{ textAlign: 'center', whiteSpace: 'pre-line' }}>
                {notPurchasableReason}
              </Typography>
            )}
          </Stack>
          <Typography variant="body1" sx={{ textAlign: 'right' }} children={<PriceDisplay price={product.price} />} />
        </Stack>
      </CardContent>
      <CardActions>
        <Button variant="outlined" color="primary" disabled={disabled} children={showDetailStr} fullWidth />
      </CardActions>
    </StyledProductImageCard>
  )
}

const getOneItemCheckoutMessages = (t: TFunction<'shop'>) => ({
  paymentFailed: t('product.checkout.paymentFailed'),
  preparingFailed: t('product.checkout.preparingFailed'),
})

type ProductListStateType = {
  openDialog: boolean
  resetKey: string
  product?: Product
  oneItemOrderData?: CartItemAppendRequest
}

// 매니페스트(mdx-components.json) props 노출용 로컬 타입. react-docgen-typescript 는 임포트한 타입 별칭
// (schemas 의 ProductListQueryParams)의 멤버를 추출하지 못하므로 같은 구조를 여기서 다시 선언한다.
// 두 타입이 어긋나면 아래 useProducts(client, qs) 호출에서 컴파일 에러가 나므로 드리프트가 방지된다.
type ProductListProps = {
  /** 조회할 카테고리 그룹 코드. 지정하면 해당 그룹의 상품만 보여준다. */
  category_group?: string
  /** 조회할 카테고리 코드. 지정하면 해당 카테고리의 상품만 보여준다. */
  category?: string
}

const ProductListContent: FC<{ qs: ProductListProps }> = ({ qs }) => {
  const { t } = useShopTranslation()
  const shopAPIClient = useShopClient()
  const oneItemOrderStartMutation = usePrepareOneItemOrderMutation(shopAPIClient)
  const { checkout } = usePortOneCheckout(oneItemOrderStartMutation, getOneItemCheckoutMessages(t))
  const { data } = useProducts(shopAPIClient, qs)

  const [state, setState] = useState<ProductListStateType>(() => ({
    openDialog: false,
    resetKey: Math.random().toString(36).substring(2),
  }))

  const foldAll = () => setState((ps) => ({ ...ps, resetKey: Math.random().toString(36).substring(2) }))
  const openDialog = () => setState((ps) => ({ ...ps, openDialog: true }))
  const closeDialog = () => setState((ps) => ({ ...ps, openDialog: false }))
  const setProductDataAndOpenDialog = (oneItemOrderData: CartItemAppendRequest) => {
    // 부모 리렌더링에 따른 form 상태 초기화를 숨기기 위해 accordion을 닫습니다.
    // TODO: FIXME: form 상태가 애초에 초기화되면 안됩니다. form 내부 값을 초기화되지 않도록 막고, 접히지 않도록 하세요.
    foldAll()
    setState((ps) => ({ ...ps, oneItemOrderData }))
    openDialog()
  }

  const onFormSubmit = (customer_info: CustomerInfo) => {
    if (!state.oneItemOrderData) return

    closeDialog()
    checkout({ ...state.oneItemOrderData, customer_info })
  }

  const noProductsStr = t('product.empty')

  if (isEmpty(data)) {
    return (
      <Typography variant="body1" color="error">
        {noProductsStr}
      </Typography>
    )
  }

  return (
    <>
      <CustomerInfoFormDialog
        open={state.openDialog}
        closeFunc={closeDialog}
        onSubmit={onFormSubmit}
        defaultValue={ticketInfoToCustomerInfo(state.oneItemOrderData?.ticket_info)}
      />
      <OneDetailsOpener resetKey={state.resetKey}>
        {data.map((p) => (
          <FoldableProductItem
            disabled={oneItemOrderStartMutation.isPending}
            key={p.id}
            product={p}
            startPurchaseProcess={setProductDataAndOpenDialog}
          />
        ))}
      </OneDetailsOpener>
    </>
  )
}

/**
 * 상품 목록을 접이식(아코디언) 형태로 보여주는 컴포넌트. 각 상품을 펼치면 설명·옵션 선택·기부 금액 입력이 나오고,
 * 장바구니 담기와 즉시 구매를 처리한다.
 * @example <Shop__Feature__ProductList category="tshirt" />
 */
export const ProductList: FC<ProductListProps> = (qs) => {
  return (
    <ErrorBoundary fallback={<div>상품 목록을 불러오는 중 문제가 발생했습니다.</div>}>
      <Suspense fallback={<CircularProgress />}>
        <Stack spacing={2}>
          <ProductListContent qs={qs} />
        </Stack>
      </Suspense>
    </ErrorBoundary>
  )
}

type ProductImageCardListStateType = {
  openProductDialog: boolean
  openCustomerInfoDialog: boolean
  product?: Product
  oneItemOrderData?: CartItemAppendRequest
}

const ProductImageCardListContent: FC<{ qs: ProductListProps }> = ({ qs }) => {
  const { t } = useShopTranslation()
  const shopAPIClient = useShopClient()
  const oneItemOrderStartMutation = usePrepareOneItemOrderMutation(shopAPIClient)
  const { checkout } = usePortOneCheckout(oneItemOrderStartMutation, getOneItemCheckoutMessages(t))
  const { data } = useProducts(shopAPIClient, qs)

  const [state, setState] = useState<ProductImageCardListStateType>({
    openProductDialog: false,
    openCustomerInfoDialog: false,
  })

  const openProductDialog = (product: Product) => setState((ps) => ({ ...ps, product, openProductDialog: true }))
  const closeProductDialog = () => setState((ps) => ({ ...ps, openProductDialog: false }))
  const openCustomerInfoDialog = () => setState((ps) => ({ ...ps, openCustomerInfoDialog: true }))
  const closeCustomerInfoDialog = () => setState((ps) => ({ ...ps, openCustomerInfoDialog: false }))
  const setProductDataAndOpenDialog = (oneItemOrderData: CartItemAppendRequest) => {
    closeProductDialog()
    setState((ps) => ({ ...ps, oneItemOrderData }))
    openCustomerInfoDialog()
  }

  const onFormSubmit = (customer_info: CustomerInfo) => {
    if (!state.oneItemOrderData) return

    closeCustomerInfoDialog()
    checkout({ ...state.oneItemOrderData, customer_info })
  }

  const noProductsStr = t('product.empty')

  if (isEmpty(data)) {
    return (
      <Typography variant="body1" color="error">
        {noProductsStr}
      </Typography>
    )
  }

  return (
    <>
      <CustomerInfoFormDialog
        open={state.openCustomerInfoDialog}
        closeFunc={closeCustomerInfoDialog}
        onSubmit={onFormSubmit}
        defaultValue={ticketInfoToCustomerInfo(state.oneItemOrderData?.ticket_info)}
      />
      <DialogedProductItem
        open={state.openProductDialog}
        onClose={closeProductDialog}
        product={state.product}
        startPurchaseProcess={setProductDataAndOpenDialog}
      />
      <Grid>
        {data.map((p) => (
          <ProductImageCard disabled={oneItemOrderStartMutation.isPending} key={p.id} product={p} showDetail={openProductDialog} />
        ))}
      </Grid>
    </>
  )
}

/**
 * 상품 목록을 이미지 카드 그리드로 보여주는 컴포넌트. 카드를 누르면 상세 다이얼로그가 열려 옵션 선택·구매가 가능하다.
 * @example <Shop__Feature__ProductImageCardList category_group="merch" />
 */
export const ProductImageCardList: FC<ProductListProps> = (qs) => {
  return (
    <ErrorBoundary fallback={<div>상품 목록을 불러오는 중 문제가 발생했습니다.</div>}>
      <Suspense fallback={<CircularProgress />}>
        <Stack spacing={2}>
          <ProductImageCardListContent qs={qs} />
        </Stack>
      </Suspense>
    </ErrorBoundary>
  )
}
