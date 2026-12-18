// #region Imports & Context
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type MouseEvent,
  type SetStateAction,
} from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Header, type NavSection } from './Header';
import { SearchBar, type SearchFilterState } from './SearchBar';
import { Footer } from './Footer';
import { FlyToCartLayer, type FlyBallTask } from './FlyToCartBall';
import { WishlistDrawer } from './WishlistDrawer';
import { ContactWidget } from './ContactWidget';
import { FALLBACK_PRODUCTS, fetchProducts } from '../services/productApi';
import type { ProductItem } from './ProductCard';
import type { CartEntry } from '../pages/CartPage';
import type { AuthMode, CustomerAccount } from '../pages/AuthPage';
// #endregion

// #region Types & Storage Keys
const INITIAL_FILTERS: SearchFilterState = {
  keyword: '',
  categoryCode: '',
  priceRange: 'all',
  onlyInStock: false,
};

const CART_STORAGE_KEY = 'happystore_cart_v1';
const CURRENT_USER_STORAGE_KEY = 'happystore_current_user_v1';
const WISHLIST_STORAGE_KEY = 'happystore_wishlist_v1';
const ADMIN_PRODUCTS_STORAGE_KEY = 'happystore_admin_products_v1';

interface StoreContextValue {
  products: ProductItem[];
  isLoading: boolean;
  usingFallback: boolean;
  filters: SearchFilterState;
  setFilters: Dispatch<SetStateAction<SearchFilterState>>;
  resetFilters: () => void;
  cartItems: CartEntry[];
  cartCount: number;
  wishlistIds: (number | string)[];
  currentUser: CustomerAccount | null;
  setCurrentUser: (user: CustomerAccount | null) => void;
  handleAddToCart: (product: ProductItem, event?: MouseEvent<HTMLButtonElement>) => void;
  handleUpdateQuantity: (productId: number | string, delta: number) => void;
  handleRemoveCartItem: (productId: number | string) => void;
  handleClearCart: () => void;
  handleToggleWishlist: (product: ProductItem) => void;
  handleSelectProduct: (product: ProductItem) => void;
  handleAddProductItem: (newItem: ProductItem) => void;
  handleUpdateProductItem: (updatedItem: ProductItem) => void;
  handleDeleteProductItem: (productId: number | string) => void;
  handleResetAdminProducts: () => void;
  openAuth: (mode: AuthMode) => void;
  logout: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore phải được dùng bên trong Layout');
  }
  return ctx;
}

function readAdminSavedProducts(): ProductItem[] | null {
  try {
    const raw = localStorage.getItem(ADMIN_PRODUCTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProductItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveAdminProducts(list: ProductItem[]) {
  try {
    localStorage.setItem(ADMIN_PRODUCTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}
// #endregion

// #region Layout Component
export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [flyTasks, setFlyTasks] = useState<FlyBallTask[]>([]);
  const [filters, setFilters] = useState<SearchFilterState>(INITIAL_FILTERS);
  const [products, setProducts] = useState<ProductItem[]>(
    () => readAdminSavedProducts() ?? FALLBACK_PRODUCTS
  );
  const [isLoading, setIsLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  const [currentUser, setCurrentUser] = useState<CustomerAccount | null>(() => {
    try {
      const raw = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CustomerAccount;
      return {
        ...parsed,
        role: parsed.role ?? 'customer',
      };
    } catch {
      return null;
    }
  });

  const [cartItems, setCartItems] = useState<CartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<(number | string)[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as (number | string)[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
      }
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  }, [wishlistIds]);

  useEffect(() => {
    const cachedAdminList = readAdminSavedProducts();
    if (cachedAdminList) {
      setProducts(cachedAdminList);
      setIsLoading(false);
      setUsingFallback(false);
      return;
    }

    const controller = new AbortController();
    (async () => {
      setIsLoading(true);
      try {
        const data = await fetchProducts(controller.signal);
        setProducts(data);
        setUsingFallback(false);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setProducts(FALLBACK_PRODUCTS);
          setUsingFallback(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    })();
    return () => controller.abort();
  }, []);

  // #region Scroll Header & SearchBar Behavior
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const syncDimensions = () => {
      const headerEl = document.querySelector('.site-header') as HTMLElement | null;
      const searchEl = document.querySelector('.search-bar') as HTMLElement | null;
      const hHeight = headerEl ? headerEl.offsetHeight : 74;
      const sHeight = !isAdminRoute && searchEl ? searchEl.offsetHeight : 0;
      document.documentElement.style.setProperty('--header-offset', `${hHeight}px`);
      document.documentElement.style.setProperty(
        '--top-bars-height',
        sHeight > 0 ? `${hHeight + sHeight + 16}px` : `${hHeight + 12}px`
      );
    };

    const applyBarsState = (visible: boolean) => {
      syncDimensions();
      const headerEl = document.querySelector('.site-header') as HTMLElement | null;
      const searchEl = document.querySelector('.search-bar') as HTMLElement | null;
      if (headerEl) {
        headerEl.classList.toggle('site-header--visible', visible);
        headerEl.classList.toggle('site-header--hidden', !visible);
      }
      if (searchEl) {
        searchEl.classList.toggle('search-bar--visible', visible);
        searchEl.classList.toggle('search-bar--hidden', !visible);
        searchEl.classList.remove('search-bar--pinned-top');
      }
    };

    applyBarsState(true);

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const diff = currentY - lastScrollY;
        if (currentY <= 80) applyBarsState(true);
        else if (diff > 6) applyBarsState(false);
        else if (diff < -6) applyBarsState(true);
        lastScrollY = Math.max(0, currentY);
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname, isAdminRoute]);
  // #endregion

  const activeNav: NavSection = useMemo(() => {
    const p = location.pathname;
    if (p.startsWith('/products')) return 'products';
    if (p.startsWith('/promotions')) return 'promotions';
    if (p.startsWith('/new')) return 'new';
    if (p.startsWith('/news')) return 'news';
    if (p.startsWith('/about')) return 'about';
    return 'home';
  }, [location.pathname]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartItems]
  );

  const handleAddToCart = useCallback(
    (product: ProductItem, event?: MouseEvent<HTMLButtonElement>) => {
      if (product.stock <= 0) return;
      const rect = event?.currentTarget.getBoundingClientRect();
      const startX = rect
        ? rect.left + rect.width / 2
        : event?.clientX ?? window.innerWidth / 2;
      const startY = rect
        ? rect.top + rect.height / 2
        : event?.clientY ?? window.innerHeight / 2;

      setFlyTasks((prev) => [
        ...prev,
        { id: Date.now() + Math.random(), startX, startY },
      ]);

      setCartItems((prev) => {
        const existing = prev.find((entry) => entry.product.id === product.id);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + 1);
          return prev.map((entry) =>
            entry.product.id === product.id
              ? { ...entry, product, quantity: nextQty }
              : entry
          );
        }
        return [...prev, { product, quantity: 1 }];
      });
    },
    []
  );

  const handleCompleteFly = useCallback((id: number) => {
    setFlyTasks((prev) => prev.filter((task) => task.id !== id));
  }, []);

  const handleUpdateQuantity = useCallback(
    (productId: number | string, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((entry) => {
            if (entry.product.id !== productId) return entry;
            const nextQty = entry.quantity + delta;
            if (nextQty <= 0) return null;
            return { ...entry, quantity: Math.min(entry.product.stock, nextQty) };
          })
          .filter((entry): entry is CartEntry => entry !== null)
      );
    },
    []
  );

  const handleRemoveCartItem = useCallback((productId: number | string) => {
    setCartItems((prev) => prev.filter((entry) => entry.product.id !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleToggleWishlist = useCallback((product: ProductItem) => {
    setWishlistIds((prev) =>
      prev.includes(product.id)
        ? prev.filter((id) => id !== product.id)
        : [...prev, product.id]
    );
  }, []);

  const handleSelectProduct = useCallback(
    (product: ProductItem) => {
      setIsWishlistOpen(false);
      navigate(`/products/${product.id}`);
    },
    [navigate]
  );

  // #region Admin Product CRUD
  const handleAddProductItem = useCallback((newItem: ProductItem) => {
    setProducts((prev) => {
      const next = [newItem, ...prev];
      saveAdminProducts(next);
      return next;
    });
  }, []);

  const handleUpdateProductItem = useCallback((updatedItem: ProductItem) => {
    setProducts((prev) => {
      const next = prev.map((p) =>
        String(p.id) === String(updatedItem.id) ? updatedItem : p
      );
      saveAdminProducts(next);
      return next;
    });
  }, []);

  const handleDeleteProductItem = useCallback((productId: number | string) => {
    setProducts((prev) => {
      const next = prev.filter((p) => String(p.id) !== String(productId));
      saveAdminProducts(next);
      return next;
    });
    setCartItems((prev) =>
      prev.filter((entry) => String(entry.product.id) !== String(productId))
    );
    setWishlistIds((prev) =>
      prev.filter((id) => String(id) !== String(productId))
    );
  }, []);

  const handleResetAdminProducts = useCallback(() => {
    try {
      localStorage.removeItem(ADMIN_PRODUCTS_STORAGE_KEY);
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
    setProducts(FALLBACK_PRODUCTS);
  }, []);
  // #endregion

  const handleSelectNav = useCallback(
    (nav: NavSection) => {
      setIsWishlistOpen(false);
      const map: Record<NavSection, string> = {
        home: '/',
        products: '/products',
        promotions: '/promotions',
        new: '/new',
        news: '/news',
        about: '/about',
      };
      navigate(map[nav]);
    },
    [navigate]
  );

  const openAuth = useCallback(
    (mode: AuthMode) => {
      setIsWishlistOpen(false);
      navigate(`/auth?mode=${mode}`);
    },
    [navigate]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    if (location.pathname.startsWith('/admin')) {
      navigate('/');
    }
  }, [location.pathname, navigate]);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleSelectCategoryFromFooter = useCallback(
    (code: string) => {
      setFilters((prev) => ({ ...prev, categoryCode: code }));
      setIsWishlistOpen(false);
      navigate('/products');
    },
    [navigate]
  );

  const contextValue: StoreContextValue = {
    products,
    isLoading,
    usingFallback,
    filters,
    setFilters,
    resetFilters,
    cartItems,
    cartCount,
    wishlistIds,
    currentUser,
    setCurrentUser,
    handleAddToCart,
    handleUpdateQuantity,
    handleRemoveCartItem,
    handleClearCart,
    handleToggleWishlist,
    handleSelectProduct,
    handleAddProductItem,
    handleUpdateProductItem,
    handleDeleteProductItem,
    handleResetAdminProducts,
    openAuth,
    logout,
  };

  return (
    <StoreContext.Provider value={contextValue}>
      <FlyToCartLayer tasks={flyTasks} onComplete={handleCompleteFly} />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onToggleOpen={() => setIsWishlistOpen((prev) => !prev)}
        onClose={() => setIsWishlistOpen(false)}
        products={products}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onClearWishlist={() => setWishlistIds([])}
      />

      <Header
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        cartCount={cartCount}
        onOpenCart={() => {
          setIsWishlistOpen(false);
          navigate('/cart');
        }}
        currentUser={currentUser}
        onOpenAuth={openAuth}
        onLogout={logout}
      />

      {!isAdminRoute && (
        <SearchBar
          filters={filters}
          trendingProducts={products}
          onChangeFilters={(next) => {
            setFilters(next);
            if (location.pathname === '/about') {
              navigate('/products');
            }
          }}
          onSelectTrending={() => navigate('/products')}
          onSubmit={() => navigate('/products')}
          onResetFilters={resetFilters}
        />
      )}

      <main className="shop-container">
        <Outlet />
      </main>

      <Footer
        onSelectNav={handleSelectNav}
        onSelectCategoryCode={handleSelectCategoryFromFooter}
      />

      <ContactWidget />
    </StoreContext.Provider>
  );
}
// #endregion