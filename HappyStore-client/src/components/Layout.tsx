// #region Imports & Context
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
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
import { fetchCategories, fetchProducts } from '../services/productApi';
import { getErrorMessage } from '../services/api';
import {
  fetchMyCart,
  fetchMyWishlist,
  saveMyCart,
  saveMyWishlist,
} from '../services/accountService';
import type { Category, ProductQuery } from '../types/api';
import type { ProductItem } from './ProductCard';
import type { Brand } from '../services/brandService';
import { getBrands } from '../services/brandService';
import type { CartEntry } from '../pages/CartPage';
import type { AuthMode } from '../pages/AuthPage';
import type { User } from '../types/auth';
import { useAuth } from '../hooks/useAuth';
// #endregion

// #region Types & Storage Keys
const INITIAL_FILTERS: SearchFilterState = {
  keyword: '',
  categoryCode: '',
  priceRange: 'all',
  onlyInStock: false,
};

const CART_STORAGE_KEY = (userId?: number) =>
  userId ? `happystore_cart_v1_${userId}` : 'happystore_cart_v1_guest';
const WISHLIST_STORAGE_KEY = (userId?: number) =>
  userId ? `happystore_wishlist_v1_${userId}` : 'happystore_wishlist_v1_guest';

function makeProductQuery(filters: SearchFilterState): ProductQuery {
  const query: ProductQuery = {
    keyword: filters.keyword.trim() || undefined,
    categoryCode: filters.categoryCode || undefined,
    inStock: filters.onlyInStock ? true : undefined,
  };
  if (filters.priceRange === 'under-150k') query.priceMax = 149999;
  if (filters.priceRange === '150k-300k') {
    query.priceMin = 150000;
    query.priceMax = 300000;
  }
  if (filters.priceRange === 'over-300k') query.priceMin = 300001;
  return query;
}

interface StoreContextValue {
  products: ProductItem[];
  isLoading: boolean;
  productError: string | null;
  categories: Category[];
  categoryError: string | null;
  retryCategories: () => void;
  brands: Brand[];
  brandError: string | null;
  retryBrands: () => void;
  refreshProducts: () => Promise<void>;
  filters: SearchFilterState;
  setFilters: Dispatch<SetStateAction<SearchFilterState>>;
  resetFilters: () => void;
  cartItems: CartEntry[];
  cartCount: number;
  wishlistIds: (number | string)[];
  currentUser: User | null;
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

// #endregion

// #region Layout Component
export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const { user: currentUser, logout: authLogout } = useAuth();

  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [flyTasks, setFlyTasks] = useState<FlyBallTask[]>([]);
  const [filters, setFilters] = useState<SearchFilterState>(INITIAL_FILTERS);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [productError, setProductError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryReloadKey, setCategoryReloadKey] = useState(0);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandError, setBrandError] = useState<string | null>(null);
  const [brandReloadKey, setBrandReloadKey] = useState(0);

  const [cartItems, setCartItems] = useState<CartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY());
      return raw ? (JSON.parse(raw) as CartEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<(number | string)[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY());
      return raw ? (JSON.parse(raw) as (number | string)[]) : [];
    } catch {
      return [];
    }
  });
const [accountReady, setAccountReady] = useState(false);
  const productsRef = useRef<ProductItem[]>(products);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    let cancelled = false;
    const userId = currentUser?.id;

    const load = async () => {
      if (isLoading) return;
      try {
        if (userId) {
          const [cart, wishlist] = await Promise.all([
            fetchMyCart(),
            fetchMyWishlist(),
          ]);
          if (cancelled) return;
          setCartItems(
            cart
              .map((entry) => {
                const product = productsRef.current.find(
                  (item) => String(item.id) === String(entry.productId)
                );
                return product
                  ? { product, quantity: entry.quantity }
                  : null;
              })
              .filter((entry): entry is CartEntry => entry !== null)
          );
          setWishlistIds(wishlist);
        } else {
          try {
            const raw = localStorage.getItem(CART_STORAGE_KEY());
            setCartItems(raw ? (JSON.parse(raw) as CartEntry[]) : []);
          } catch {
            setCartItems([]);
          }
          try {
            const raw = localStorage.getItem(WISHLIST_STORAGE_KEY());
            setWishlistIds(raw ? (JSON.parse(raw) as (number | string)[]) : []);
          } catch {
            setWishlistIds([]);
          }
        }
      } catch {
        setCartItems([]);
        setWishlistIds([]);
      } finally {
        if (!cancelled) setAccountReady(true);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, isLoading]);

  useEffect(() => {
    if (!accountReady) return;
    const userId = currentUser?.id;
    if (userId) {
      saveMyCart(
        cartItems.map((entry) => ({
          productId: Number(entry.product.id),
          quantity: entry.quantity,
        }))
      ).catch(() => {
        // Bỏ qua lỗi đồng bộ, dữ liệu vẫn có trên trình duyệt
      });
      saveMyWishlist(wishlistIds.map(Number)).catch(() => {
        // Bỏ qua lỗi đồng bộ, dữ liệu vẫn có trên trình duyệt
      });
      return;
    }
    try {
      localStorage.setItem(CART_STORAGE_KEY(), JSON.stringify(cartItems));
      localStorage.setItem(WISHLIST_STORAGE_KEY(), JSON.stringify(wishlistIds));
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  }, [accountReady, cartItems, wishlistIds, currentUser?.id]);

  const loadProducts = useCallback(
    async (query: ProductQuery, signal?: AbortSignal) => {
    setIsLoading(true);
    setProductError(null);
    try {
      const data = await fetchProducts(signal, query);
      setProducts(data);
    } catch (error) {
      if (!signal?.aborted) {
        setProductError(getErrorMessage(error));
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
    },
    []
  );
  const productQuery = useMemo(() => makeProductQuery(filters), [filters]);
  const refreshProducts = useCallback(
    () => loadProducts(productQuery),
    [loadProducts, productQuery]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => void loadProducts(productQuery, controller.signal),
      350
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProducts, productQuery]);

  useEffect(() => {
    const controller = new AbortController();
    getBrands(controller.signal)
      .then(setBrands)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setBrandError(getErrorMessage(error));
      });
    return () => controller.abort();
  }, [brandReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((result) => {
        setCategories(result);
        setCategoryError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategoryError(getErrorMessage(error));
        }
      });
    return () => controller.abort();
  }, [categoryReloadKey]);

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
    const matchesRoute = (route: string) =>
      p === route || p.startsWith(`${route}/`);
    if (matchesRoute('/products')) return 'products';
    if (matchesRoute('/promotions')) return 'promotions';
    if (matchesRoute('/news')) return 'news';
    if (matchesRoute('/new')) return 'new';
    if (matchesRoute('/about')) return 'about';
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
    setProducts((prev) => [newItem, ...prev]);
  }, []);

  const handleUpdateProductItem = useCallback((updatedItem: ProductItem) => {
    setProducts((prev) =>
      prev.map((p) =>
        String(p.id) === String(updatedItem.id) ? updatedItem : p
      )
    );
  }, []);

  const handleDeleteProductItem = useCallback((productId: number | string) => {
    setProducts((prev) =>
      prev.filter((p) => String(p.id) !== String(productId))
    );
    setCartItems((prev) =>
      prev.filter((entry) => String(entry.product.id) !== String(productId))
    );
    setWishlistIds((prev) =>
      prev.filter((id) => String(id) !== String(productId))
    );
  }, []);

  const handleResetAdminProducts = useCallback(() => {
    void refreshProducts();
  }, [refreshProducts]);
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
    authLogout();
    setCartItems([]);
    setWishlistIds([]);
    setFilters(INITIAL_FILTERS);
    setIsWishlistOpen(false);
    localStorage.removeItem(CART_STORAGE_KEY(currentUser?.id));
    localStorage.removeItem(WISHLIST_STORAGE_KEY(currentUser?.id));
    navigate('/');
  }, [authLogout, currentUser?.id, navigate]);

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
    productError,
    categories,
    categoryError,
    retryCategories: () => {
      setCategoryError(null);
      setCategoryReloadKey((key) => key + 1);
    },
    brands,
    brandError,
    retryBrands: () => {
      setBrandError(null);
      setBrandReloadKey((key) => key + 1);
    },
    refreshProducts,
    filters,
    setFilters,
    resetFilters,
    cartItems,
    cartCount,
    wishlistIds,
    currentUser,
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
        onOpenAuth={openAuth}
        onLogout={logout}
      />

      {!isAdminRoute && (
        <SearchBar
          filters={filters}
          categories={categories}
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
        categories={categories}
        onSelectNav={handleSelectNav}
        onSelectCategoryCode={handleSelectCategoryFromFooter}
      />

      <ContactWidget />
    </StoreContext.Provider>
  );
}
// #endregion