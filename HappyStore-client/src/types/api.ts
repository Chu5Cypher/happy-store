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
