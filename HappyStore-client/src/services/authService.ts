import { apiRequest } from './api';
import type { AuthResponse, User } from '../types/auth';

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function loginWithGoogle(idToken: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
}

export function register(
  fullName: string,
  email: string,
  phone: string,
  address: string,
  password: string
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName, email, phone, address, password }),
  });
}

export function getCurrentUser(): Promise<User> {
  return apiRequest<User>('/auth/me');
}
