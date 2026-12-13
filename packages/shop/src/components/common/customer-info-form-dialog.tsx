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

    return (
      <Dialog open={open} onClose={closeFunc} fullWidth maxWidth="sm">
        <DialogTitle>{t('customerInfo.title')}</DialogTitle>
        <DialogContent>
          <form ref={formRef}>
            <Stack spacing={2} sx={{ py: 2 }}>
              <TextField name="name" label={t('customerInfo.name')} defaultValue={defaultValue?.name} required fullWidth />
              <TextField name="organization" label={t('customerInfo.organization')} defaultValue={defaultValue?.organization} fullWidth />
              <TextField
                name="email"
                label={t('contactField.email')}
                defaultValue={defaultValue?.email || userInfo?.data.user.email}
                type="email"
                required
                fullWidth
              />
              <TextField
                name="phone"
                label={t('contactField.phone')}
                defaultValue={defaultValue?.phone}
                slotProps={{
                  htmlInput: {
                    pattern: PHONE_REGEX.source,
                    title: t('contactField.phoneInvalid'),
                  },
                }}
                fullWidth
                required
              />
            </Stack>
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeFunc} color="error" children={t('customerInfo.cancel')} />
          <Button onClick={onSubmitFunc} children={t('customerInfo.submit')} />
        </DialogActions>
      </Dialog>
    )
  }
)
