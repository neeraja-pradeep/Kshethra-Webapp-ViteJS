import { useState } from 'react'
import type { FormEvent } from 'react'

import { toFailure, toFieldErrors } from '@/core/error/result'
import { Alert, Button, Input, Modal } from '@/shared/ui'

import { useUpdateShippingAddressMutation } from '@/features/store/application/queries/useStoreOrderMutations'
import type { StoreOrderAddress } from '@/features/store/domain/entities/store-order'

export interface ShippingAddressModalProps {
  orderId: number
  address: StoreOrderAddress | null
  onClose: () => void
  onSaved: () => void
}

const EMPTY: StoreOrderAddress = {
  name: '',
  phoneNumber: '',
  street: '',
  city: '',
  state: '',
  country: 'India',
  pincode: '',
}

/** Limits are the server's column widths. */
const FIELDS: readonly {
  key: keyof StoreOrderAddress
  /** The server's name for it, which is how its errors are keyed. */
  wireKey: string
  label: string
  maxLength: number
  required: boolean
  wide?: boolean
}[] = [
  { key: 'name', wireKey: 'name', label: 'Name', maxLength: 128, required: false },
  { key: 'phoneNumber', wireKey: 'phone_number', label: 'Phone', maxLength: 20, required: false },
  { key: 'street', wireKey: 'street', label: 'Street', maxLength: 255, required: true, wide: true },
  { key: 'city', wireKey: 'city', label: 'City', maxLength: 100, required: true },
  { key: 'state', wireKey: 'state', label: 'State', maxLength: 100, required: true },
  { key: 'country', wireKey: 'country', label: 'Country', maxLength: 100, required: true },
  { key: 'pincode', wireKey: 'pincode', label: 'Pincode', maxLength: 20, required: true },
]

const FORM_ID = 'shipping-address-form'

/** Corrects where one order is delivered. */
export function ShippingAddressModal({ orderId, address, onClose, onSaved }: ShippingAddressModalProps) {
  const [values, setValues] = useState<StoreOrderAddress>(address ?? EMPTY)
  const save = useUpdateShippingAddressMutation()

  const fieldErrors = toFieldErrors(save.error)
  const failure = toFailure(save.error)
  // A field's own error is drawn under it; anything else needs saying up top.
  const generalError = failure && Object.keys(fieldErrors).length === 0 ? failure.message : null
  const complete = FIELDS.every((f) => !f.required || values[f.key].trim() !== '')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!complete || save.isPending) return
    save.mutate({ orderId, address: values }, { onSuccess: onSaved })
  }

  return (
    <Modal
      open
      // Closing mid-save would hide whether it went through.
      onClose={save.isPending ? undefined : onClose}
      title={address ? 'Edit shipping address' : 'Add shipping address'}
      description="Changes this order only. The customer's saved address stays as it is."
      footer={
        <>
          <Button theme="default" variant="outline" disabled={save.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} theme="primary" disabled={!complete} loading={save.isPending}>
            Save address
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-3.5 pt-1">
        {generalError && <Alert type="danger">{generalError}</Alert>}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.key} className={field.wide ? 'sm:col-span-2' : undefined}>
              <Input
                label={field.label}
                required={field.required}
                maxLength={field.maxLength}
                value={values[field.key]}
                error={fieldErrors[field.wireKey]?.[0]}
                onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      </form>
    </Modal>
  )
}
