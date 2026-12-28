import { apiRequest } from './api';

export type DiscountType = 'percent' | 'fixed';

export interface DiscountRecord {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
  name: string;
  discountType: DiscountType;
  discountValue: number;
  discountPercent: number;
  originalPrice: number;
  salePrice: number;
  promoTag: string;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  note: string;
  createdBy: number | null;
  createdByName: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface DiscountInput {
  productId: number;
  name?: string | null;
  discountType: DiscountType;
  discountValue: number;
  promoTag?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
  note?: string | null;
}

export function getAdminDiscounts(signal?: AbortSignal): Promise<DiscountRecord[]> {
  return apiRequest<DiscountRecord[]>('/discounts/admin', { signal });
}

export function createDiscount(input: DiscountInput): Promise<DiscountRecord> {
  return apiRequest<DiscountRecord>('/discounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateDiscount(
  id: number,
  input: DiscountInput
): Promise<DiscountRecord> {
  return apiRequest<DiscountRecord>(`/discounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function setDiscountStatus(
  id: number,
  isActive: boolean
): Promise<DiscountRecord> {
  return apiRequest<DiscountRecord>(`/discounts/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export async function deleteDiscount(id: number): Promise<void> {
  await apiRequest<void>(`/discounts/${id}`, { method: 'DELETE' });
}
