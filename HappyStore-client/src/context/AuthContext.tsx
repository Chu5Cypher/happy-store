import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AuthResponse, User } from '../types/auth';
import * as authService from '../services/authService';
import { ApiError, getErrorMessage, TOKEN_KEY } from '../services/api';
import { AuthContext } from './auth-context';

function saveSession(
  response: AuthResponse,
  setUser: (user: User) => void
): User {
  localStorage.setItem(TOKEN_KEY, response.token);
  setUser(response.user);
  return response.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.removeItem('happystore_users_v1');
    localStorage.removeItem('happystore_current_user_v1');
    localStorage.removeItem('happystore_orders_v1');

    if (!localStorage.getItem(TOKEN_KEY)) {
      return;
    }

    authService
      .getCurrentUser()
      .then(setUser)
      .catch((requestError: unknown) => {
        if (requestError instanceof ApiError && requestError.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          return;
        }
        setError(getErrorMessage(requestError));
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setError(null);
    return saveSession(await authService.login(email, password), setUser);
  }, []);

  const loginWithGoogle = useCallback(async (idToken: string) => {
    setError(null);
    return saveSession(
      await authService.loginWithGoogle(idToken),
      setUser
    );
  }, []);

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      phone: string,
      address: string,
      password: string
    ) => {
      setError(null);
      return saveSession(
        await authService.register(fullName, email, phone, address, password),
        setUser
      );
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setError(null);
  }, []);
  const clearError = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      login,
      loginWithGoogle,
      register,
      logout,
      clearError,
    }),
    [user, loading, error, login, loginWithGoogle, register, logout, clearError]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
