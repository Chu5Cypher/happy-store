import type { ProductItem } from '../components/ProductCard';
import type { Category, ProductQuery } from '../types/api';
import { apiRequest } from './api';
import {
  fetchCategories,
  fetchProductById,
  fetchProducts,
} from './productApi';

export type ProductInput = {
  code: string;
  name: string;
  categoryCode: string;
  price: number;
  stock: number;
  brand?: string;
  originalPrice?: number | null;
  discountPercent?: number | null;
  promoTag?: string;
  description?: string;
  isNew?: boolean;
  isHot?: boolean;
  ageGroup?: ProductItem['ageGroup'];
  minAge?: number;
  maxAge?: number;
  images?: string[];
};

export function getProducts(
  query: ProductQuery = {},
  signal?: AbortSignal
): Promise<ProductItem[]> {
  return fetchProducts(signal, query);
}

export function getProductById(
  id: number | string,
  signal?: AbortSignal
): Promise<ProductItem> {
  return fetchProductById(id, signal);
}

export function getCategories(signal?: AbortSignal): Promise<Category[]> {
  return fetchCategories(signal);
}

export function createProduct(input: ProductInput): Promise<ProductItem> {
  return apiRequest<ProductItem>('/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateProduct(
  id: number,
  input: ProductInput
): Promise<ProductItem> {
  return apiRequest<ProductItem>(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function deleteProduct(id: number): Promise<void> {
  await apiRequest<void>(`/products/${id}`, { method: 'DELETE' });
}
