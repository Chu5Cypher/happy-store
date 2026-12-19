export type User = {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  role: 'customer' | 'admin';
};

export type AuthResponse = {
  user: User;
  token: string;
};
