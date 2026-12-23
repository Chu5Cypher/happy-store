const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') ||
  'http://localhost:4000/api';

export const TOKEN_KEY = 'happystore_auth_token_v1';

type ApiErrorPayload = {
  message?: unknown;
  errors?: unknown;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function readErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const data = payload as ApiErrorPayload;
  if (Array.isArray(data.errors)) {
    const messages = data.errors
      .map((item) => {
        if (!item || typeof item !== 'object') return undefined;
        const message = (item as { message?: unknown }).message;
        return typeof message === 'string' ? message : undefined;
      })
      .filter((message): message is string => Boolean(message));
    if (messages.length > 0) return messages.join('; ');
  }
  return typeof data.message === 'string' ? data.message : undefined;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Không kết nối được máy chủ. Back-end đã chạy chưa?');
  }

  const text = await response.text();
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = undefined;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      readErrorMessage(payload) || `Máy chủ trả về lỗi HTTP ${response.status}`,
      response.status
    );
  }
  if (response.status === 204) return undefined as T;
  if (payload === undefined) {
    throw new Error('Máy chủ trả về dữ liệu không hợp lệ');
  }
  return payload as T;
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra';
}
