import { useState } from 'react'

import { Button, Icon } from '@/shared/ui'

import type { StoreOrderAddress } from '@/features/store/domain/entities/store-order'

import { ShippingAddressModal } from './ShippingAddressModal'

export interface ShippingAddressCardProps {
  orderId: number
  /** Null when the customer has since deleted the address the order was placed with. */
  address: StoreOrderAddress | null
  /** The server allows it on this order, and the caller holds the permission. */
  canEdit: boolean
  /** The page backs out on Escape, but not while the form is open over it. */
  onEditingChange: (editing: boolean) => void
  onSaved: () => void
}

const ROWS: readonly { key: keyof StoreOrderAddress; label: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'phoneNumber', label: 'Phone' },
  { key: 'street', label: 'Street' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'country', label: 'Country' },
  { key: 'pincode', label: 'Pincode' },
]

/**
 * Where the parcel goes. Every part is labelled, and a blank one shows a dash:
 * a missing phone number is something the packer needs to notice.
 */
export function ShippingAddressCard({ orderId, address, canEdit, onEditingChange, onSaved }: ShippingAddressCardProps) {
  const [editing, setEditing] = useState(false)

  function setOpen(open: boolean) {
    setEditing(open)
    onEditingChange(open)
  }

  return (
    <div className="flex min-w-0 flex-1 basis-80 flex-col gap-2.5 rounded-2xl bg-card p-5 shadow-sm">
      <div className="flex min-h-7 items-center justify-between gap-3">
        <div className="text-2xs font-semibold uppercase tracking-overline text-ink-subtle">Shipping address</div>
        {canEdit && (
          <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
            <Icon name={address ? 'pencil-simple' : 'plus'} size={14} />
            {address ? 'Edit' : 'Add address'}
          </Button>
        )}
      </div>

      {address ? (
        <dl className="m-0 grid grid-cols-[72px_1fr] gap-x-3 gap-y-1.5 text-sm">
          {ROWS.map(({ key, label }) => (
            <div key={key} className="contents">
              <dt className="text-ink-subtle">{label}</dt>
              <dd className="m-0 min-w-0 whitespace-pre-line break-words text-ink">{address[key].trim() || '—'}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="text-sm text-ink-muted">This order has no delivery address.</div>
      )}

      {editing && (
        <ShippingAddressModal
          orderId={orderId}
          address={address}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false)
            onSaved()
          }}
        />
      )}
    </div>
  )
}
