// #region Imports & Types
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../components/Layout';
import './AuthPage.css';

export type AuthMode = 'login' | 'register';
export type UserRole = 'customer' | 'admin';

export interface CustomerAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address?: string;
  role: UserRole;
}

interface StoredAccount extends CustomerAccount {
  password: string;
}

interface AuthPageProps {
  initialMode?: AuthMode;
  onAuthSuccess?: (user: CustomerAccount) => void;
  onBackHome?: () => void;
}

const USERS_STORAGE_KEY = 'happystore_users_v1';

const DEFAULT_ADMIN_ACCOUNT: StoredAccount = {
  id: 'admin_happystore_01',
  fullName: 'Quản Trị Viên HappyStore',
  email: 'admin@happystore.vn',
  phone: '0900000000',
  address: 'HappyStore HQ',
  password: 'Admin@123',
  role: 'admin',
};

function saveStoredUsers(users: StoredAccount[]) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function readStoredUsers(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    const parsed: StoredAccount[] = raw
      ? (JSON.parse(raw) as StoredAccount[])
      : [];

    const hasAdmin = parsed.some(
      (u) =>
        u.email.toLowerCase() === DEFAULT_ADMIN_ACCOUNT.email ||
        u.role === 'admin'
    );

    if (!hasAdmin) {
      const seeded = [DEFAULT_ADMIN_ACCOUNT, ...parsed];
      saveStoredUsers(seeded);
      return seeded;
    }

    return parsed.map((u) => ({
      ...u,
      role: u.role ?? 'customer',
    }));
  } catch {
    return [DEFAULT_ADMIN_ACCOUNT];
  }
}
// #endregion

// #region AuthPage Component
export function AuthPage({
  initialMode: propInitialMode,
  onAuthSuccess: propOnAuthSuccess,
  onBackHome: propOnBackHome,
}: AuthPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const store = useStore();

  const queryMode = searchParams.get('mode');
  const redirectPath = searchParams.get('redirect');
  const resolvedInitialMode: AuthMode =
    propInitialMode ?? (queryMode === 'register' ? 'register' : 'login');

  const handleAuthSuccess =
    propOnAuthSuccess ??
    ((user: CustomerAccount) => {
      store.setCurrentUser(user);
      if (user.role === 'admin') {
        navigate(redirectPath || '/admin');
        return;
      }
      navigate(redirectPath && redirectPath !== '/admin' ? redirectPath : '/');
    });

  const handleBackHome = propOnBackHome ?? (() => navigate('/'));

  const [mode, setMode] = useState<AuthMode>(resolvedInitialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    // Đảm bảo tài khoản admin luôn sẵn sàng ngay khi mở trang Auth
    readStoredUsers();
  }, []);

  useEffect(() => {
    setMode(resolvedInitialMode);
    setErrorMsg('');
  }, [resolvedInitialMode]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg('');
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      params.set('mode', next);
      return params;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    const users = readStoredUsers();

    if (mode === 'login') {
      const found = users.find(
        (u) =>
          (u.email.toLowerCase() === cleanEmail || u.phone === cleanEmail) &&
          u.password === cleanPassword
      );

      if (!found) {
        setErrorMsg(
          'Email/Số điện thoại hoặc mật khẩu chưa đúng. Nếu chưa có tài khoản, hãy chuyển sang Đăng ký.'
        );
        return;
      }

      const { password: _ignored, ...safeUser } = found;
      handleAuthSuccess({
        ...safeUser,
        role: safeUser.role ?? 'customer',
      });
      return;
    }

    // Đăng ký tài khoản mới
    if (!fullName.trim()) {
      setErrorMsg('Vui lòng nhập họ và tên khách hàng.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Vui lòng nhập số điện thoại liên hệ.');
      return;
    }
    if (cleanPassword.length < 6) {
      setErrorMsg('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }
    if (cleanPassword !== confirmPassword.trim()) {
      setErrorMsg('Mật khẩu xác nhận chưa khớp.');
      return;
    }

    const duplicated = users.some(
      (u) => u.email.toLowerCase() === cleanEmail || u.phone === phone.trim()
    );
    if (duplicated) {
      setErrorMsg('Email hoặc số điện thoại này đã được đăng ký.');
      return;
    }

    const newAccount: StoredAccount = {
      id: `user_${Date.now()}`,
      fullName: fullName.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      address: address.trim(),
      password: cleanPassword,
      role: 'customer',
    };

    saveStoredUsers([...users, newAccount]);
    const { password: _ignored, ...safeUser } = newAccount;
    handleAuthSuccess(safeUser);
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Cột trái giới thiệu */}
        <aside className="auth-aside">
          <div>
            <span className="auth-aside__badge">THÀNH VIÊN HAPPYSTORE</span>
            <h1 className="auth-aside__title">
              Chào Mừng Đến Với <span>Thế Giới Đồ Chơi</span> Sáng Tạo
            </h1>
            <p className="auth-aside__desc">
              Đăng nhập hoặc tạo tài khoản khách hàng để lưu giỏ hàng, tự động
              điền thông tin giao hàng và theo dõi ưu đãi dành riêng cho bé.
            </p>

            <ul className="auth-aside__perks">
              <li>Tự động điền thông tin nhận hàng khi thanh toán</li>
              <li>Nhận thông báo sớm các mẫu đồ chơi hàng mới</li>
              <li>Ưu đãi thành viên và miễn phí vận chuyển từ 500k</li>
            </ul>
          </div>

          <button
            type="button"
            className="auth-aside__back"
            onClick={handleBackHome}
          >
            ← Quay lại cửa hàng
          </button>
        </aside>

        {/* Cột phải Form */}
        <div className="auth-main">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`auth-tab ${
                mode === 'login' ? 'auth-tab--active' : ''
              }`}
            >
              Đăng Nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`auth-tab ${
                mode === 'register' ? 'auth-tab--active' : ''
              }`}
            >
              Đăng Ký
            </button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <div className="auth-field">
                <label className="auth-field__label" htmlFor="auth-fullname">
                  Họ và tên khách hàng *
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  className="auth-field__input"
                  placeholder="Ví dụ: Nguyễn Minh Anh"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}

            <div className="auth-field">
              <label className="auth-field__label" htmlFor="auth-email">
                {mode === 'login' ? 'Email hoặc Số điện thoại *' : 'Email *'}
              </label>
              <input
                id="auth-email"
                type={mode === 'login' ? 'text' : 'email'}
                className="auth-field__input"
                placeholder={
                  mode === 'login'
                    ? 'nhapemail@example.com hoặc 0909...'
                    : 'nhapemail@example.com'
                }
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                    className="auth-field__input"
                    placeholder="0909 123 456"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="auth-field">
                  <label className="auth-field__label" htmlFor="auth-address">
                    Địa chỉ giao hàng mặc định
                  </label>
                  <input
                    id="auth-address"
                    type="text"
                    className="auth-field__input"
                    placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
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
                className="auth-field__input"
                placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
                  className="auth-field__input"
                  placeholder="Xác nhận lại mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            )}

            {errorMsg && (
              <div className="auth-error" role="alert">
                {errorMsg}
              </div>
            )}

            <button type="submit" className="auth-submit">
              {mode === 'login' ? 'Đăng Nhập Ngay' : 'Tạo Tài Khoản Khách Hàng'}
            </button>
          </form>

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
// #endregion