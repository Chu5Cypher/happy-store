import { apiRequest } from './api';
import type { Order, OrderInput } from '../types/api';

export function createOrder(input: OrderInput): Promise<Order> {
  return apiRequest<Order>('/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchOrderById(id: number, signal?: AbortSignal): Promise<Order> {
  return apiRequest<Order>(`/orders/${id}`, { signal });
}

export type OrderSummary = {
  id: number;
  userId?: number;
  customerName?: string;
  customerEmail?: string | null;
  total: number;
  status: string;
  createdAt: string;
};

export function getMyOrders(signal?: AbortSignal): Promise<OrderSummary[]> {
  return apiRequest<OrderSummary[]>('/orders/my', { signal });
}

export function getAdminOrders(signal?: AbortSignal): Promise<OrderSummary[]> {
  return apiRequest<OrderSummary[]>('/orders/admin', { signal });
}

export function resendOrderReceipt(
  id: number
): Promise<{ emailStatus: 'sent'; recipientEmail: string }> {
  return apiRequest<{ emailStatus: 'sent'; recipientEmail: string }>(
    `/orders/${id}/resend-receipt`,
    { method: 'POST' }
  );
}
