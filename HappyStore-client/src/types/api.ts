import type { ProductItem } from '../components/ProductCard';

export interface Category {
  id: number;
  code: string;
  name: string;
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc';

export interface ProductQuery {
  keyword?: string;
  categoryId?: number;
  categoryCode?: string;
  ageGroup?: ProductItem['ageGroup'];
  priceMin?: number;
  priceMax?: number;
  inStock?: boolean;
  sort?: ProductSort;
}

export interface ProductPage {
  items: ProductItem[];
  total: number;
  page: number;
  totalPages: number;
}

export interface OrderInput {
  idempotencyKey?: string;
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  items: Array<{ productId: number; quantity: number }>;
}

export interface Order {
  id: number;
  userId: number | null;
  customerName: string;
  phone: string;
  address: string;
  total: number;
  shippingFee: number;
  status: string;
  createdAt: string;
  emailStatus?:
    | 'sent'
    | 'failed'
    | 'auth_failed'
    | 'not_configured'
    | 'already_attempted';
  items: Array<{
    productId: number;
    code: string;
    name: string;
    imageUrl: string | null;
    quantity: number;
    unitPrice: number;
  }>;
}
