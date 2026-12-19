import { apiRequest } from './api';

export interface BannerSlide {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  targetProductId: number | null;
  targetProductCode: string | null;
  targetProductName: string | null;
  targetProductImageUrl?: string | null;
  secondaryCtaLabel?: string | null;
  highlightNote?: string | null;
}

export interface ManagedBanner extends BannerSlide {
  slug: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BannerInput {
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  targetProductId: number | null;
  secondaryCtaLabel: string | null;
  highlightNote: string | null;
  sortOrder: number;
  isActive: boolean;
}

export function getBanners(signal?: AbortSignal): Promise<BannerSlide[]> {
  return apiRequest<BannerSlide[]>('/banners', { signal });
}

export function getAdminBanners(
  signal?: AbortSignal
): Promise<ManagedBanner[]> {
  return apiRequest<ManagedBanner[]>('/banners/admin', { signal });
}

export function createBanner(input: BannerInput): Promise<ManagedBanner> {
  return apiRequest<ManagedBanner>('/banners', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateBanner(
  id: number,
  input: BannerInput
): Promise<ManagedBanner> {
  return apiRequest<ManagedBanner>(`/banners/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function deleteBanner(id: number): Promise<void> {
  await apiRequest<void>(`/banners/${id}`, { method: 'DELETE' });
}
