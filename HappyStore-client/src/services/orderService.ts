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
