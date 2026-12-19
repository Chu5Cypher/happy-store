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
  secondaryCtaLabel?: string | null;
  highlightNote?: string | null;
}

export function getBanners(signal?: AbortSignal): Promise<BannerSlide[]> {
  return apiRequest<BannerSlide[]>('/banners', { signal });
}
