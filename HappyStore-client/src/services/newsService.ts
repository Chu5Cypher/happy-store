import { apiRequest } from './api';

export interface NewsArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  coverImage?: string | null;
  published: boolean;
  createdAt: string;
}

export type NewsInput = Omit<NewsArticle, 'id' | 'createdAt'>;

function normalizeArticle(article: Omit<NewsArticle, 'id'> & { id: number | string }): NewsArticle {
  return { ...article, id: String(article.id) };
}

export async function getPublishedNews(signal?: AbortSignal) {
  const articles = await apiRequest<Array<Omit<NewsArticle, 'id'> & { id: number | string }>>(
    '/news',
    { signal }
  );
  return articles.map(normalizeArticle);
}

export async function getAdminNews(signal?: AbortSignal) {
  const articles = await apiRequest<Array<Omit<NewsArticle, 'id'> & { id: number | string }>>(
    '/news/admin',
    { signal }
  );
  return articles.map(normalizeArticle);
}

export async function createNews(input: NewsInput) {
  const article = await apiRequest<Omit<NewsArticle, 'id'> & { id: number | string }>(
    '/news',
    { method: 'POST', body: JSON.stringify(input) }
  );
  return normalizeArticle(article);
}

export async function updateNews(id: number, input: NewsInput) {
  const article = await apiRequest<Omit<NewsArticle, 'id'> & { id: number | string }>(
    `/news/${id}`,
    { method: 'PUT', body: JSON.stringify(input) }
  );
  return normalizeArticle(article);
}

export function deleteNews(id: number) {
  return apiRequest<void>(`/news/${id}`, { method: 'DELETE' });
}
