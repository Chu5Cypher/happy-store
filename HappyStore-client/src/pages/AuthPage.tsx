import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import './AuthPage.css';

export type AuthMode = 'login' | 'register';
export type UserRole = 'customer' | 'admin';

function getPostAuthPath(role: UserRole, requestedPath: string | null): string {
  const safePath =
    requestedPath?.startsWith('/') && !requestedPath.startsWith('//')
      ? requestedPath
      : null;
  if (role === 'admin') return safePath ?? '/admin';
  return safePath && safePath !== '/admin' ? safePath : '/';
}

export function AuthPage() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const page = <AuthPageContent googleEnabled={Boolean(googleClientId)} />;
  return googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>{page}</GoogleOAuthProvider>
  ) : (
    page
  );
}

function AuthPageContent({ googleEnabled }: { googleEnabled: boolean }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    loading: authLoading,
    error: authError,
    login,
    loginWithGoogle,
    register,
    clearError,
  } = useAuth();

  const queryMode = searchParams.get('mode');
  const mode: AuthMode = queryMode === 'register' ? 'register' : 'login';
  const redirectPath = searchParams.get('redirect');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(getPostAuthPath(user.role, redirectPath), { replace: true });
    }
  }, [authLoading, navigate, redirectPath, user]);

  const switchMode = (next: AuthMode) => {
    setErrorMsg('');
    clearError();
    setSearchParams((previous) => {
      const params = new URLSearchParams(previous);
      params.set('mode', next);
      return params;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg('');
    clearError();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setErrorMsg('Vui lòng nhập email và mật khẩu.');
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setErrorMsg('Vui lòng nhập họ tên (tối thiểu 2 ký tự).');
        return;
      }
      if (!/^0\d{9}$/.test(phone.trim())) {
        setErrorMsg('Số điện thoại gồm 10 số, bắt đầu bằng 0.');
        return;
      }
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        setErrorMsg('Mật khẩu cần ít nhất 8 ký tự, gồm chữ cái và chữ số.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Mật khẩu xác nhận chưa khớp.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const authenticatedUser =
        mode === 'login'
          ? await login(cleanEmail, password)
          : await register(
              fullName.trim(),
              cleanEmail,
              phone.trim(),
              address.trim(),
              password
            );
      navigate(getPostAuthPath(authenticatedUser.role, redirectPath), {
        replace: true,
      });
    } catch (requestError) {
      setErrorMsg(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (idToken?: string) => {
    if (!idToken) {
      setErrorMsg('Google không trả về thông tin xác thực. Vui lòng thử lại.');
      return;
    }

    setErrorMsg('');
    clearError();
    setSubmitting(true);
    try {
      const authenticatedUser = await loginWithGoogle(idToken);
      navigate(getPostAuthPath(authenticatedUser.role, redirectPath), {
        replace: true,
      });
    } catch (requestError) {
      setErrorMsg(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <aside className="auth-aside">
          <div>
            <span className="auth-aside__badge">THÀNH VIÊN HAPPYSTORE</span>
            <h1 className="auth-aside__title">
              Chào Mừng Đến Với <span>Thế Giới Đồ Chơi</span> Sáng Tạo
            </h1>
            <p className="auth-aside__desc">
              Đăng nhập hoặc tạo tài khoản khách hàng để tự động điền thông tin
              giao hàng và theo dõi các đơn hàng.
            </p>
            <ul className="auth-aside__perks">
              <li>Tự động điền thông tin nhận hàng khi thanh toán</li>
              <li>Theo dõi trạng thái các đơn hàng</li>
              <li>Ưu đãi thành viên và miễn phí vận chuyển từ 500k</li>
            </ul>
          </div>
          <button
            type="button"
            className="auth-aside__back"
            onClick={() => navigate('/')}
          >
            ← Quay lại cửa hàng
          </button>
        </aside>

        <div className="auth-main">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`auth-tab ${mode === 'login' ? 'auth-tab--active' : ''}`}
            >
              Đăng Nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`auth-tab ${mode === 'register' ? 'auth-tab--active' : ''}`}
            >
              Đăng Ký
            </button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {mode === 'register' && (
              <div className="auth-field">
                <label className="auth-field__label" htmlFor="auth-fullname">
                  Họ và tên khách hàng *
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  className="auth-field__input"
                  placeholder="Ví dụ: Nguyễn Minh Anh"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                />
              </div>
            )}

            <div className="auth-field">
              <label className="auth-field__label" htmlFor="auth-email">
                Email *
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                className="auth-field__input"
                placeholder="nhapemail@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="auth-field">
                  <label className="auth-field__label" htmlFor="auth-phone">
                    Số điện thoại *
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    className="auth-field__input"
                    placeholder="0909 123 456"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </div>

                <div className="auth-field">
                  <label className="auth-field__label" htmlFor="auth-address">
                    Địa chỉ giao hàng mặc định
                  </label>
                  <input
                    id="auth-address"
                    type="text"
                    autoComplete="street-address"
                    className="auth-field__input"
                    placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                  />
                </div>
              </>
            )}

            <div className="auth-field">
              <label className="auth-field__label" htmlFor="auth-password">
                Mật khẩu *
              </label>
              <input
                id="auth-password"
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="auth-field__input"
                placeholder={mode === 'login' ? 'Nhập mật khẩu' : 'Tối thiểu 8 ký tự, gồm chữ và số'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            {mode === 'register' && (
              <div className="auth-field">
                <label className="auth-field__label" htmlFor="auth-confirm">
                  Nhập lại mật khẩu *
                </label>
                <input
                  id="auth-confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                  className="auth-field__input"
                  placeholder="Xác nhận lại mật khẩu"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </div>
            )}

            {(errorMsg || authError) && (
              <div className="auth-error" role="alert">
                {errorMsg || authError}
              </div>
            )}

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting
                ? 'Đang xử lý...'
                : mode === 'login'
                  ? 'Đăng Nhập Ngay'
                  : 'Tạo Tài Khoản Khách Hàng'}
            </button>
          </form>

          <div className="auth-google">
            <span className="auth-google__divider">hoặc tiếp tục bằng</span>
            {googleEnabled ? (
              <GoogleLogin
                onSuccess={(response) =>
                  void handleGoogleSuccess(response.credential)
                }
                onError={() => setErrorMsg('Không thể đăng nhập bằng Google. Vui lòng thử lại.')}
                text={mode === 'register' ? 'signup_with' : 'signin_with'}
                shape="rectangular"
                size="large"
                width="100%"
              />
            ) : (
              <p className="auth-google__hint">
                Google chưa được bật. Hãy đặt cùng OAuth Client ID trong{' '}
                <code>HappyStore-client/.env</code> (
                <code>VITE_GOOGLE_CLIENT_ID</code>) và{' '}
                <code>HappyStore-server/.env</code> (
                <code>GOOGLE_CLIENT_ID</code>), rồi khởi động lại ứng dụng.
              </p>
            )}
          </div>

          <p className="auth-switch-hint">
            {mode === 'login' ? (
              <>
                Chưa có tài khoản HappyStore?{' '}
                <button type="button" onClick={() => switchMode('register')}>
                  Đăng ký ngay
                </button>
              </>
            ) : (
              <>
                Đã có tài khoản?{' '}
                <button type="button" onClick={() => switchMode('login')}>
                  Đăng nhập
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
