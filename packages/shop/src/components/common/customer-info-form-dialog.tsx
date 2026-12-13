import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material'
import { Suspense } from '@suspensive/react'
import { type FC, type MouseEventHandler, useRef } from 'react'

import { getFormValue, isFormValid } from '@frontend/common/utils'
import { useShopClient, useUserStatus } from '@frontend/shop/hooks'
import { useShopTranslation } from '@frontend/shop/locales'
import type { CustomerInfo } from '@frontend/shop/schemas'
import { PHONE_REGEX } from '@frontend/shop/utils'

type CustomerInfoFormDialogPropsType = {
  open: boolean
  closeFunc: () => void
  onSubmit?: (formData: CustomerInfo) => void
  defaultValue?: CustomerInfo | null
}

export const CustomerInfoFormDialog: FC<CustomerInfoFormDialogPropsType> = Suspense.with(
  { fallback: <CircularProgress /> },
  ({ open, closeFunc, onSubmit, defaultValue }) => {
    const formRef = useRef<HTMLFormElement | null>(null)

    const { t } = useShopTranslation()
    const shopAPIClient = useShopClient()
    const { data: userInfo } = useUserStatus(shopAPIClient)

    const onSubmitFunc: MouseEventHandler<HTMLButtonElement> = (e) => {
      e.preventDefault()
      e.stopPropagation()
      if (isFormValid(formRef?.current)) onSubmit?.(getFormValue<CustomerInfo>({ form: formRef.current }))
    }

    const titleStr = t('customerInfo.title')
    const cancelButtonText = t('customerInfo.cancel')
    const submitButtonText = t('customerInfo.submit')
    const nameLabelStr = t('customerInfo.name')
    const organizationLabelStr = t('customerInfo.organization')
    const emailLabelStr = t('customerInfo.email')
    const phoneLabelStr = t('customerInfo.phone')
    const phoneValidationFailedStr = t('customerInfo.phoneInvalid')

    return (
      <Dialog open={open} onClose={closeFunc} fullWidth maxWidth="sm">
        <DialogTitle>{titleStr}</DialogTitle>
        <DialogContent>
          <form ref={formRef}>
            <Stack spacing={2} sx={{ py: 2 }}>
              <TextField name="name" label={nameLabelStr} defaultValue={defaultValue?.name} required fullWidth />
              <TextField name="organization" label={organizationLabelStr} defaultValue={defaultValue?.organization} fullWidth />
              <TextField
                name="email"
                label={emailLabelStr}
                defaultValue={defaultValue?.email || userInfo?.data.user.email}
                type="email"
                required
                fullWidth
              />
              <TextField
                name="phone"
                label={phoneLabelStr}
                defaultValue={defaultValue?.phone}
                slotProps={{
                  htmlInput: {
                    pattern: PHONE_REGEX.source,
                    title: phoneValidationFailedStr,
                  },
                }}
                fullWidth
                required
              />
            </Stack>
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeFunc} color="error" children={cancelButtonText} />
          <Button onClick={onSubmitFunc} children={submitButtonText} />
        </DialogActions>
      </Dialog>
    )
  }
)
