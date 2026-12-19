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
  total: number;
  status: string;
  createdAt: string;
};

export function getMyOrders(signal?: AbortSignal): Promise<OrderSummary[]> {
  return apiRequest<OrderSummary[]>('/orders/my', { signal });
}
