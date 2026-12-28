import { apiRequest } from './api';

export type RemoteCartEntry = {
  productId: number;
  quantity: number;
};

export function fetchMyCart(signal?: AbortSignal): Promise<RemoteCartEntry[]> {
  return apiRequest<RemoteCartEntry[]>('/me/cart', { signal });
}

export function saveMyCart(entries: RemoteCartEntry[]): Promise<RemoteCartEntry[]> {
  return apiRequest<RemoteCartEntry[]>('/me/cart', {
    method: 'PUT',
    body: JSON.stringify({ items: entries }),
  });
}

export function fetchMyWishlist(signal?: AbortSignal): Promise<number[]> {
  return apiRequest<number[]>('/me/wishlist', { signal });
}

export function saveMyWishlist(productIds: number[]): Promise<number[]> {
  return apiRequest<number[]>('/me/wishlist', {
    method: 'PUT',
    body: JSON.stringify({ productIds }),
  });
}