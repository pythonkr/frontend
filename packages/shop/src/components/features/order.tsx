import {
  type AccordionProps,
  Button,
  CircularProgress,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { ErrorBoundary, Suspense } from '@suspensive/react'
import { enqueueSnackbar, type OptionsObject } from 'notistack'
import type { FC, ReactNode } from 'react'
import { useForm, type UseFormRegister } from 'react-hook-form'
import { isEmpty, isNullish } from 'remeda'

import { OneDetailsOpener, PrimaryStyledDetails } from '@frontend/common/components/mdx-components'
import { useBackendContext } from '@frontend/common/hooks/useAPI'
import { formatBackendErrorMessage } from '@frontend/shop/apis'
import { OrderProductRelationOptionInput, PriceDisplay, SignInGuard, TicketInfoDisplay } from '@frontend/shop/components/common'
import { InfoRow, InfoTitleRow } from '@frontend/shop/components/common/info-table'
import {
  useIssueCertificateMutation,
  useOneItemRefundMutation,
  useOrderProductPatchMutation,
  useOrderRefundMutation,
  useOrders,
  useShopClient,
} from '@frontend/shop/hooks'
import { useShopTranslation } from '@frontend/shop/locales'
import type { Order, OrderProductItem, TicketInfoRequest } from '@frontend/shop/schemas'
import { getTicketFieldLabels, isOrderProductOptionModifiable, isTicketFormFieldKey, PHONE_REGEX, TICKET_FORM_FIELD } from '@frontend/shop/utils'

type OrderProductRelationItemProps = Omit<AccordionProps, 'children'> & {
  order: Order
  prodRel: OrderProductItem
  isPending: boolean
  oneItemRefundMutation: ReturnType<typeof useOneItemRefundMutation>
  orderProductPatchMutation: ReturnType<typeof useOrderProductPatchMutation>
  issueCertificateMutation: ReturnType<typeof useIssueCertificateMutation>
}

// 티켓 참가자 정보 수정 입력. 읽기 전용은 TicketInfoDisplay가 담당. 저장 버튼은 상위에서 옵션과 통합.
const TicketInfoEditFields: FC<{
  donationAllowed: boolean
  isPending: boolean
  register: UseFormRegister<Record<string, string>>
}> = ({ donationAllowed, isPending, register }) => {
  const { t } = useShopTranslation()
  const { ref: nameRef, ...nameRest } = register(TICKET_FORM_FIELD.name, { required: true })
  const { ref: orgRef, ...orgRest } = register(TICKET_FORM_FIELD.organization)
  const { ref: emailRef, ...emailRest } = register(TICKET_FORM_FIELD.email, { required: true })
  const { ref: phoneRef, ...phoneRest } = register(TICKET_FORM_FIELD.phone, { required: true, pattern: PHONE_REGEX })
  const { ref: contributionRef, ...contributionRest } = register(TICKET_FORM_FIELD.contribution_message)

  const labels = getTicketFieldLabels(t)
  const phoneTitle = t('order.phoneInvalid')

  return (
    <>
      <Table size="small">
        <TableBody>
          <InfoTitleRow title={labels.title} />
          <InfoRow
            label={labels.name}
            value={<TextField inputRef={nameRef} {...nameRest} size="small" fullWidth required disabled={isPending} />}
            labelSx={{ width: '30%' }}
          />
          <InfoRow label={labels.organization} value={<TextField inputRef={orgRef} {...orgRest} size="small" fullWidth disabled={isPending} />} />
          <InfoRow
            label={labels.email}
            value={<TextField inputRef={emailRef} {...emailRest} size="small" fullWidth type="email" required disabled={isPending} />}
          />
          <InfoRow
            label={labels.phone}
            value={
              <TextField
                inputRef={phoneRef}
                {...phoneRest}
                size="small"
                fullWidth
                required
                disabled={isPending}
                slotProps={{ htmlInput: { pattern: PHONE_REGEX.source, title: phoneTitle } }}
              />
            }
          />
          {donationAllowed && (
            <InfoRow
              label={labels.contribution}
              value={<TextField inputRef={contributionRef} {...contributionRest} size="small" fullWidth multiline minRows={2} disabled={isPending} />}
            />
          )}
        </TableBody>
      </Table>
      <br />
    </>
  )
}

const OrderProductRelationItem: FC<OrderProductRelationItemProps> = ({
  order,
  prodRel,
  isPending,
  oneItemRefundMutation,
  orderProductPatchMutation,
  issueCertificateMutation,
  ...props
}) => {
  const { t } = useShopTranslation()
  const ticketInfo = prodRel.ticket_info
  // 백엔드 PATCH는 status=paid에서만 허용되므로 그 외에는 읽기 전용.
  const ticketEditable = prodRel.is_ticket && prodRel.status === 'paid'
  const donationAllowed = prodRel.product.donation_allowed

  const { control, handleSubmit, getValues, watch, register, formState } = useForm<Record<string, string>>({
    mode: 'all',
    defaultValues: {
      [TICKET_FORM_FIELD.name]: ticketInfo?.name ?? '',
      [TICKET_FORM_FIELD.organization]: ticketInfo?.organization ?? '',
      [TICKET_FORM_FIELD.email]: ticketInfo?.email ?? '',
      [TICKET_FORM_FIELD.phone]: ticketInfo?.phone ?? '',
      [TICKET_FORM_FIELD.contribution_message]: ticketInfo?.contribution_message ?? '',
    },
  })
  const modifiableOptionRels = prodRel.options.filter((optionRel) => isOrderProductOptionModifiable(optionRel))
  const currentCustomOptionValues: { [k: string]: string } = modifiableOptionRels.reduce(
    (acc, optionRel) => ({
      ...acc,
      [optionRel.id]: optionRel.custom_response,
    }),
    {}
  )

  // React Compiler를 쓰지 않으므로 watch()의 메모이제이션 비호환은 영향이 없다
  // oxlint-disable-next-line react/incompatible-library
  const watchedValues = watch()
  const hasModifiedOption = modifiableOptionRels.some((optionRel) => {
    const watchedValue = watchedValues[optionRel.product_option_group.id]
    return watchedValue !== undefined && watchedValue !== optionRel.custom_response
  })
  // 티켓 필드는 defaultValues로 등록되어 dirtyFields가 원본 대비 변경 여부를 추적 (되돌리면 자동 해제).
  const hasModifiedTicket = ticketEditable && Object.values(TICKET_FORM_FIELD).some((key) => formState.dirtyFields[key])

  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  const canModify = modifiableOptionRels.length > 0 || ticketEditable
  // 저장은 "수정 중인 영역"의 유효성만 봐야 함. errors 키는 옵션(그룹 id) 또는 티켓(__ticket_*).
  // 손대지 않은 레거시 티켓 데이터가 옵션 저장을 막지 않도록 티켓 유효성은 티켓 수정 시에만 적용.
  const optionHasError = Object.keys(formState.errors).some((key) => !isTicketFormFieldKey(key))
  const ticketHasError = Object.keys(formState.errors).some(isTicketFormFieldKey)
  const saveBtnDisabled =
    isPending ||
    order.current_status === 'refunded' ||
    (!hasModifiedOption && !hasModifiedTicket) ||
    optionHasError ||
    (hasModifiedTicket && ticketHasError)

  const refundOneProductStr = t('order.refundOneItem')
  const refundedStr = t('order.itemRefunded')
  const saveStr = t('order.save')
  const succeededToRefundOrderStr = t('order.refundSucceeded')
  const failedToRefundOrderStr = t('order.refundOneItemFailed')
  const succeededToSaveStr = t('order.saveSucceeded')
  const failedToSaveStr = t('order.saveFailed')

  const refundBtnDisabled = isPending || !isNullish(prodRel.not_refundable_reason)
  const refundBtnText = isNullish(prodRel.not_refundable_reason)
    ? refundOneProductStr
    : prodRel.status === 'refunded'
      ? refundedStr
      : prodRel.not_refundable_reason

  const scanCodeDisabled = isPending || prodRel.status === 'refunded'
  const scanCodeBtnText = t('order.scanCode')

  const certificateDownloadable = prodRel.certificate_status === 'issuable' || prodRel.certificate_status === 'issued'
  const certificateBtnText = t('order.downloadCertificate')
  const failedToIssueCertificateStr = t('order.issueCertificateFailed')

  const issueCertificate = () =>
    issueCertificateMutation.mutate(
      { order_id: order.id, order_product_relation_id: prodRel.id },
      {
        onSuccess: ({ download_url }) => window.open(download_url, '_blank', 'noopener,noreferrer'),
        onError: (error) => addSnackbar(formatBackendErrorMessage(error, failedToIssueCertificateStr), 'error'),
      }
    )

  const refundOneItem = () =>
    oneItemRefundMutation.mutate(
      { order_id: order.id, order_product_relation_id: prodRel.id },
      {
        onSuccess: () => addSnackbar(succeededToRefundOrderStr, 'success'),
        onError: (error) => addSnackbar(formatBackendErrorMessage(error, failedToRefundOrderStr), 'error'),
      }
    )
  // 변경된 옵션 답변과 (티켓이면) 참가자 정보를 한 번의 PATCH로 저장.
  const onSave = () => {
    const values = getValues()
    // 수정 가능한 옵션 중 폼 값이 원본과 달라진 것만. 폼 필드명은 product_option_group의 id.
    const options = modifiableOptionRels.flatMap((optionRel) => {
      const value = values[optionRel.product_option_group.id]
      return value !== undefined && value !== currentCustomOptionValues[optionRel.id]
        ? [{ order_product_option_relation: optionRel.id, custom_response: value }]
        : []
    })

    let ticket_info: TicketInfoRequest | undefined
    if (hasModifiedTicket && ticketInfo) {
      ticket_info = {
        name: values[TICKET_FORM_FIELD.name],
        email: values[TICKET_FORM_FIELD.email],
        phone: values[TICKET_FORM_FIELD.phone],
        organization: values[TICKET_FORM_FIELD.organization] ?? '',
      }
      if (donationAllowed) ticket_info.contribution_message = values[TICKET_FORM_FIELD.contribution_message] ?? ''
    }

    if (!options.length && !ticket_info) return

    orderProductPatchMutation.mutate(
      {
        order_id: order.id,
        order_product_relation_id: prodRel.id,
        ...(options.length ? { options } : {}),
        ...(ticket_info ? { ticket_info } : {}),
      },
      {
        onSuccess: () => addSnackbar(succeededToSaveStr, 'success'),
        onError: (error) => addSnackbar(formatBackendErrorMessage(error, failedToSaveStr), 'error'),
      }
    )
  }

  const actionButtons = (
    <Stack
      direction="column"
      spacing={2}
      sx={{
        flexGrow: 1,
      }}>
      {prodRel.scancode_url && (
        <a href={prodRel.scancode_url} target="_blank" rel="noopener noreferrer">
          <Button variant="contained" fullWidth children={scanCodeBtnText} disabled={scanCodeDisabled} />
        </a>
      )}
      {certificateDownloadable && (
        <Button variant="contained" fullWidth onClick={issueCertificate} disabled={isPending} children={certificateBtnText} />
      )}
      <Stack
        direction="row"
        spacing={2}
        sx={{
          flexGrow: 1,
        }}>
        {canModify && (
          <Button variant="contained" fullWidth onClick={onSave} disabled={saveBtnDisabled}>
            {saveStr}
          </Button>
        )}
        <Button variant="contained" fullWidth onClick={refundOneItem} disabled={refundBtnDisabled}>
          {refundBtnText}
        </Button>
      </Stack>
    </Stack>
  )

  return (
    <PrimaryStyledDetails {...props} key={prodRel.id} summary={<Typography variant="h6">{prodRel.product.name}</Typography>} actions={actionButtons}>
      {prodRel.ticket_info &&
        (ticketEditable ? (
          <TicketInfoEditFields donationAllowed={donationAllowed} isPending={isPending} register={register} />
        ) : (
          <TicketInfoDisplay ticketInfo={prodRel.ticket_info} />
        ))}
      <form onSubmit={(e) => void handleSubmit(() => {})(e)}>
        <Stack spacing={2} sx={{ width: '100%' }}>
          {prodRel.options.map((optionRel) => (
            <OrderProductRelationOptionInput
              key={optionRel.product_option_group.id + (optionRel.product_option?.id || '')}
              optionRel={optionRel}
              disabled={isPending}
              control={control}
            />
          ))}
        </Stack>
      </form>
    </PrimaryStyledDetails>
  )
}

type OrderItemProps = Omit<AccordionProps, 'children'> & { order: Order; disabled?: boolean }

const OrderItem: FC<OrderItemProps> = ({ order, disabled, ...props }) => {
  const { t } = useShopTranslation()
  const { backendApiDomain } = useBackendContext()
  const shopAPIClient = useShopClient()
  const orderRefundMutation = useOrderRefundMutation(shopAPIClient)
  const oneItemRefundMutation = useOneItemRefundMutation(shopAPIClient)
  const orderProductPatchMutation = useOrderProductPatchMutation(shopAPIClient)
  const issueCertificateMutation = useIssueCertificateMutation(shopAPIClient)

  const addSnackbar = (c: string | ReactNode, variant: OptionsObject['variant']) =>
    enqueueSnackbar(c, { variant, anchorOrigin: { vertical: 'bottom', horizontal: 'center' } })

  const refundFullOrderStr = t('order.refundFullOrder')
  const orderFullyRefundedStr = t('order.fullyRefunded')
  const receiptStr = t('order.receipt')
  const orderedPriceStr = t('order.orderedPrice')
  const statusStr = t('order.status')
  const productsInOrderStr = t('order.productsInOrder')
  const succeededToRefundFullOrderStr = t('order.refundSucceeded')
  const failedToRefundFullOrderStr = t('order.refundFullOrderFailed')

  const refundOrder = () =>
    orderRefundMutation.mutate(
      { order_id: order.id },
      {
        onSuccess: () => addSnackbar(succeededToRefundFullOrderStr, 'success'),
        onError: (error) => addSnackbar(formatBackendErrorMessage(error, failedToRefundFullOrderStr), 'error'),
      }
    )
  const openReceipt = () => window.open(`${backendApiDomain}/v1/shop/orders/${order.id}/receipt/`, '_blank')

  const isPending =
    disabled ||
    orderRefundMutation.isPending ||
    oneItemRefundMutation.isPending ||
    orderProductPatchMutation.isPending ||
    issueCertificateMutation.isPending
  const refundBtnDisabled = isPending || !isNullish(order.not_fully_refundable_reason)
  const receiptBtnDisabled = isPending || order.current_status === 'pending'
  const btnText = isNullish(order.not_fully_refundable_reason)
    ? refundFullOrderStr
    : order.current_status === 'refunded'
      ? orderFullyRefundedStr
      : order.not_fully_refundable_reason
  const orderInfoStr = t('order.orderInfo')
  const orderCustomerInfoStr = t('order.customerInfo')
  const customerNameStr = t('order.customerName')
  const customerOrganizationStr = t('order.customerOrganization')
  const customerEmailStr = t('order.customerEmail')
  const customerPhoneStr = t('order.customerPhone')

  const actionButtons = (
    <>
      <Button variant="contained" fullWidth onClick={openReceipt} disabled={receiptBtnDisabled} children={receiptStr} />
      <Button variant="contained" fullWidth onClick={refundOrder} disabled={refundBtnDisabled} children={btnText} />
    </>
  )

  const isFullyRefunded = order.current_status === 'refunded'
  const summaryNode = (
    <Typography variant="h5" sx={isFullyRefunded ? { textDecoration: 'line-through', color: 'text.disabled' } : undefined}>
      {order.name}
    </Typography>
  )

  return (
    <PrimaryStyledDetails {...props} summary={summaryNode} actions={actionButtons}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell align="center" sx={{ width: '30%' }} />
            <TableCell align="left" sx={{ width: '70%' }} />
          </TableRow>
        </TableHead>
        <TableBody>
          <InfoTitleRow title={orderInfoStr} />
          <InfoRow label={orderedPriceStr} value={<PriceDisplay price={order.first_paid_price} />} />
          <InfoRow label={statusStr} value={t(`order.paymentStatus.${order.current_status}`)} />
          {order.customer_info && (
            <>
              <InfoTitleRow title={orderCustomerInfoStr} />
              <InfoRow label={customerNameStr} value={order.customer_info.name} />
              <InfoRow label={customerOrganizationStr} value={order.customer_info.organization || 'N/A'} />
              <InfoRow label={customerEmailStr} value={order.customer_info.email} />
              <InfoRow label={customerPhoneStr} value={order.customer_info.phone} />
            </>
          )}
        </TableBody>
      </Table>
      <br />
      <Typography variant="h6">{productsInOrderStr}</Typography>
      <br />
      <Stack spacing={2}>
        <OneDetailsOpener>
          {order.products.map((prodRel) => (
            <OrderProductRelationItem
              key={prodRel.id}
              order={order}
              prodRel={prodRel}
              isPending={isPending}
              oneItemRefundMutation={oneItemRefundMutation}
              orderProductPatchMutation={orderProductPatchMutation}
              issueCertificateMutation={issueCertificateMutation}
            />
          ))}
        </OneDetailsOpener>
      </Stack>
      <br />
      <Divider />
    </PrimaryStyledDetails>
  )
}

type OrderListProps = {
  /** `true`면 주문을 연도별로 묶어서 보여준다. */
  groupByYear?: boolean
}

const OrderListContent: FC<{ groupByYear: boolean }> = ({ groupByYear }) => {
  const { t } = useShopTranslation()
  const shopAPIClient = useShopClient()
  const { data } = useOrders(shopAPIClient)

  const noOrdersStr = t('order.empty')

  if (isEmpty(data)) {
    return (
      <Typography variant="body1" color="error">
        {noOrdersStr}
      </Typography>
    )
  }

  if (!groupByYear) {
    return (
      <OneDetailsOpener>
        {data.map((item) => (
          <OrderItem key={item.id} order={item} />
        ))}
      </OneDetailsOpener>
    )
  }

  const ordersByYear = new Map<number, Order[]>()
  for (const order of data) {
    const year = new Date(order.first_paid_at).getFullYear()
    if (!ordersByYear.has(year)) ordersByYear.set(year, [])
    ordersByYear.get(year)!.push(order)
  }
  const sortedYears = [...ordersByYear.keys()].sort((a, b) => b - a)

  return (
    <Stack spacing={4}>
      {sortedYears.map((year) => (
        <Stack key={year} spacing={1}>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {year}
          </Typography>
          <Divider />
          <OneDetailsOpener>
            {ordersByYear.get(year)!.map((item) => (
              <OrderItem key={item.id} order={item} />
            ))}
          </OneDetailsOpener>
        </Stack>
      ))}
    </Stack>
  )
}

/**
 * 로그인 사용자의 주문 내역 목록. 각 주문을 접이식으로 펼쳐 주문 정보·고객 정보·상품 목록을 보여주고,
 * 환불(전체/단일)·영수증·참가확인서 발급·티켓 참가자 정보 수정을 처리한다. 비로그인 시 로그인 안내를 보여준다.
 * @example <Shop__Feature__OrderList groupByYear />
 */
export const OrderList: FC<OrderListProps> = ({ groupByYear = false }) => {
  return (
    <SignInGuard>
      <ErrorBoundary fallback={<div>주문 내역을 불러오는 중 문제가 발생했습니다.</div>}>
        <Suspense fallback={<CircularProgress />}>
          <Stack spacing={2}>
            <OrderListContent groupByYear={groupByYear} />
          </Stack>
        </Suspense>
      </ErrorBoundary>
    </SignInGuard>
  )
}
