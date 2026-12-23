import { apiRequest } from './api';

export interface Brand {
  id: number;
  name: string;
  logoUrl: string;
}

export function getBrands(signal?: AbortSignal): Promise<Brand[]> {
  return apiRequest<Brand[]>('/brands', { signal });
}

export function getAdminBrands(
  signal?: AbortSignal
): Promise<Array<Pick<Brand, 'id' | 'name'>>> {
  return apiRequest<Array<Pick<Brand, 'id' | 'name'>>>('/brands/admin', {
    signal,
  });
}
