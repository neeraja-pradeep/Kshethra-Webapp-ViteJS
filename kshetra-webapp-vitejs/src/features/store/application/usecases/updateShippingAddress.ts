import type { Result } from '@/core/error/result'
import type { StoreOrderAddress, StoreOrderDetail } from '@/features/store/domain/entities/store-order'
import { storeOrderRepository } from '@/features/store/infrastructure/repositories/storeOrder.repository.impl'

/** Corrects this order's delivery address. The customer's saved one is not touched. */
export function updateShippingAddress(orderId: number, address: StoreOrderAddress): Promise<Result<StoreOrderDetail>> {
  return storeOrderRepository.updateShippingAddress(orderId, address)
}
