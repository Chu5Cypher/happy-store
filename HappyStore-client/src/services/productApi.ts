import type { ProductItem } from '../components/ProductCard';
import { apiRequest } from './api';
import type { Category, ProductPage, ProductQuery } from '../types/api';

const PAGE_SIZE = 50;

function toQueryString(query: ProductQuery, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, page, limit: PAGE_SIZE })) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  return params.toString();
}

export async function fetchProducts(
  signal?: AbortSignal,
  query: ProductQuery = {}
): Promise<ProductItem[]> {
  const products: ProductItem[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const result = await apiRequest<ProductPage>(
      `/products?${toQueryString(query, page)}`,
      { signal }
    );
    if (!Array.isArray(result.items) || !Number.isInteger(result.totalPages)) {
      throw new Error('Dữ liệu danh sách sản phẩm từ máy chủ không hợp lệ');
    }
    products.push(
      ...result.items.map((product) => ({
        ...product,
        images: Array.isArray(product.images) ? product.images : [],
      }))
    );
    totalPages = result.totalPages;
    page += 1;
  }

  return products;
}

export async function fetchProductById(
  id: number | string,
  signal?: AbortSignal
): Promise<ProductItem> {
  return apiRequest<ProductItem>(`/products/${encodeURIComponent(id)}`, {
    signal,
  });
}

export async function fetchCategories(
  signal?: AbortSignal
): Promise<Category[]> {
  const categories = await apiRequest<Category[]>('/categories', { signal });
  if (!Array.isArray(categories)) {
    throw new Error('Dữ liệu danh mục từ máy chủ không hợp lệ');
  }
  return categories;
}
