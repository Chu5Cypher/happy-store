// #region Imports & Types
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../components/Layout';
import { getDiscountPercent, type ProductItem } from '../components/ProductCard';
import type { UserRole } from './AuthPage';
import './AdminPage.css';

type AdminSectionKey =
  | 'products'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'news'
  | 'reviews'
  | 'messages';

type OrderStatus = 'pending' | 'shipping' | 'completed' | 'cancelled';

interface OrderLineItem {
  code: string;
  name: string;
  price: number;
  quantity: number;
}

interface ManagedOrder {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderLineItem[];
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
  status: OrderStatus;
}

interface AdminMenuEntry {
  key: AdminSectionKey;
  icon: string;
  label: string;
  description: string;
}

interface ProductFormState {
  id: number | string | null;
  code: string;
  name: string;
  price: string;
  originalPrice: string;
  discountPercent: string;
  stock: string;
  categoryCode: string;
  brand: string;
  ageGroup: string;
  isNew: boolean;
  isHot: boolean;
  promoTag: string;
  imageUrl: string;
}

interface ManagedAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address?: string;
  password: string;
  role: UserRole;
  locked?: boolean;
}

interface NewsArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  coverImage?: string;
  published: boolean;
  createdAt: string;
}

interface ManagedReview {
  id: string;
  storageKey: string;
  productId: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  approved: boolean;
}

interface SupportChatMessage {
  id: string;
  sender: 'customer' | 'shop';
  senderName: string;
  topic?: string;
  text: string;
  createdAt: string;
}

const ADMIN_MENU_ITEMS: AdminMenuEntry[] = [
  {
    key: 'products',
    icon: '🧸',
    label: 'Sản phẩm đăng bán',
    description: 'Thêm, sửa, xóa và gắn nhãn sản phẩm',
  },
  {
    key: 'inventory',
    icon: '📦',
    label: 'Kho hàng',
    description: 'Theo dõi tồn kho và nhập xuất nhanh',
  },
  {
    key: 'orders',
    icon: '🧾',
    label: 'Quản lý đơn hàng',
    description: 'Xác nhận, giao hàng & theo dõi doanh thu',
  },
  {
    key: 'customers',
    icon: '👤',
    label: 'Tài khoản khách hàng',
    description: 'Quản lý thành viên, phân quyền & khóa',
  },
  {
    key: 'news',
    icon: '📰',
    label: 'Quản lý tin tức',
    description: 'Đăng bài, chỉnh sửa & xuất bản tin',
  },
  {
    key: 'reviews',
    icon: '⭐',
    label: 'Đánh giá khách hàng',
    description: 'Duyệt hiển thị & xóa nhận xét sao',
  },
  {
    key: 'messages',
    icon: '💬',
    label: 'Tin nhắn phản hồi',
    description: 'Đọc & trả lời khách nhắn cho shop',
  },
];

const USERS_STORAGE_KEY = 'happystore_users_v1';
const NEWS_STORAGE_KEY = 'happystore_news_v1';
const CHAT_STORAGE_KEY = 'happystore_support_chat_v1';
const ORDERS_STORAGE_KEY = 'happystore_orders_v1';

const EMPTY_PRODUCT_FORM: ProductFormState = {
  id: null,
  code: '',
  name: '',
  price: '',
  originalPrice: '',
  discountPercent: '',
  stock: '15',
  categoryCode: 'MH',
  brand: 'HappyStore',
  ageGroup: '3-6',
  isNew: true,
  isHot: false,
  promoTag: '',
  imageUrl: '',
};

const SEED_NEWS: NewsArticle[] = [
  {
    id: 'news_01',
    title: 'Bộ sưu tập xe mô hình & lắp ghép mới cập bến tháng này',
    category: 'Hàng mới',
    summary:
      'Hơn 20 mẫu mô hình tỉ lệ chuẩn và bộ xếp hình sáng tạo đã lên kệ tại HappyStore.',
    content:
      'HappyStore vừa nhập về lô đồ chơi mô hình kim loại và xếp hình trí tuệ an toàn cho bé từ 3 đến 12 tuổi, ưu đãi giảm 20% trong tuần đầu ra mắt.',
    published: true,
    createdAt: '14/12/2026',
  },
  {
    id: 'news_02',
    title: 'Cẩm nang chọn đồ chơi phát triển tư duy theo từng độ tuổi',
    category: 'Cẩm nang cho bé',
    summary:
      'Gợi ý chọn đồ chơi phù hợp cho giai đoạn 1-3 tuổi, 3-6 tuổi và 6-12 tuổi.',
    content:
      'Lựa chọn đúng độ tuổi giúp bé rèn luyện vận động tinh, khả năng tập trung và tư duy logic mà không gây nhàm chán.',
    published: true,
    createdAt: '10/12/2026',
  },
];

const SEED_ORDERS: ManagedOrder[] = [
  {
    id: 'DH102401',
    createdAt: '14/12/2026 09:20',
    customerName: 'Nguyễn Minh Anh',
    customerPhone: '0909 123 456',
    customerAddress: '12 Nguyễn Huệ, Bến Nghé, Quận 1, TP.HCM',
    items: [
      {
        code: 'LG001',
        name: 'Bộ Xếp Hình Thành Phố Sáng Tạo',
        price: 320000,
        quantity: 1,
      },
    ],
    subtotal: 320000,
    shippingFee: 30000,
    grandTotal: 350000,
    status: 'pending',
  },
];

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

function readOrders(): ManagedOrder[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(SEED_ORDERS));
      return SEED_ORDERS;
    }
    const list = JSON.parse(raw) as ManagedOrder[];
    return Array.isArray(list) ? list : SEED_ORDERS;
  } catch {
    return SEED_ORDERS;
  }
}

function saveOrders(list: ManagedOrder[]) {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function readAccounts(): ManagedAccount[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as ManagedAccount[];
    return Array.isArray(list)
      ? list.map((u) => ({ ...u, role: u.role ?? 'customer' }))
      : [];
  } catch {
    return [];
  }
}

function saveAccounts(list: ManagedAccount[]) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function readNews(): NewsArticle[] {
  try {
    const raw = localStorage.getItem(NEWS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(SEED_NEWS));
      return SEED_NEWS;
    }
    const list = JSON.parse(raw) as NewsArticle[];
    return Array.isArray(list) ? list : SEED_NEWS;
  } catch {
    return SEED_NEWS;
  }
}

function saveNews(list: NewsArticle[]) {
  try {
    localStorage.setItem(NEWS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function readAllReviews(products: ProductItem[]): ManagedReview[] {
  const results: ManagedReview[] = [];
  const productMap = new Map<string, string>();
  products.forEach((p) => productMap.set(String(p.id), p.name));

  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('happystore_reviews')) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
      if (!Array.isArray(parsed)) continue;

      const keySuffix = key.replace('happystore_reviews_', '');
      parsed.forEach((r, idx) => {
        const pid = String(r.productId ?? keySuffix ?? 'unknown');
        results.push({
          id: String(r.id ?? `${key}_${idx}`),
          storageKey: key,
          productId: pid,
          productName:
            String(r.productName ?? '') ||
            productMap.get(pid) ||
            `Sản phẩm #${pid}`,
          authorName: String(
            r.authorName ?? r.userName ?? r.fullName ?? 'Khách hàng'
          ),
          rating: Number(r.rating ?? 5),
          comment: String(r.comment ?? r.content ?? ''),
          createdAt: String(r.createdAt ?? 'Gần đây'),
          approved: r.approved !== false,
        });
      });
    }
  } catch {
    // Bỏ qua lỗi đọc storage
  }

  return results;
}

function readSupportMessages(): SupportChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SupportChatMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSupportMessages(list: SupportChatMessage[]) {
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function renderOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'shipping':
      return <span className="admin-pill admin-pill--info">Đang giao</span>;
    case 'completed':
      return <span className="admin-pill admin-pill--ok">Hoàn tất</span>;
    case 'cancelled':
      return <span className="admin-pill admin-pill--danger">Đã hủy</span>;
    default:
      return <span className="admin-pill admin-pill--warn">Chờ xác nhận</span>;
  }
}
// #endregion

// #region AdminPage Component
export default function AdminPage() {
  const {
    products,
    currentUser,
    handleAddProductItem,
    handleUpdateProductItem,
    handleDeleteProductItem,
    handleResetAdminProducts,
  } = useStore();

  const [activeMenu, setActiveMenu] = useState<AdminSectionKey>('products');
  const [bannerNotice, setBannerNotice] = useState('');

  // #region State 1: Sản phẩm đăng bán
  const [productForm, setProductForm] =
    useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [productSearch, setProductSearch] = useState('');
  const [productError, setProductError] = useState('');
  // #endregion

  // #region State 2: Kho hàng
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  // #endregion

  // #region State 3: Đơn hàng
  const [orders, setOrders] = useState<ManagedOrder[]>(readOrders);
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  // #endregion

  // #region State 4: Tài khoản khách hàng
  const [accounts, setAccounts] = useState<ManagedAccount[]>(readAccounts);
  const [accountSearch, setAccountSearch] = useState('');
  // #endregion

  // #region State 5: Tin tức
  const [newsList, setNewsList] = useState<NewsArticle[]>(readNews);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState('Tin tức cửa hàng');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsCover, setNewsCover] = useState('');
  const [newsPublished, setNewsPublished] = useState(true);
  // #endregion

  // #region State 6: Đánh giá khách hàng
  const [reviews, setReviews] = useState<ManagedReview[]>(() =>
    readAllReviews(products)
  );
  const [starFilter, setStarFilter] = useState<number>(0);
  // #endregion

  // #region State 7: Tin nhắn phản hồi khách hàng
  const [chatMessages, setChatMessages] =
    useState<SupportChatMessage[]>(readSupportMessages);
  const [adminReplyText, setAdminReplyText] = useState('');
  // #endregion

  const countsByMenu = useMemo(() => {
    const customerMessagesCount = chatMessages.filter(
      (m) => m.sender === 'customer'
    ).length;
    const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const revenueCompleted = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.grandTotal, 0);

    return {
      products: products.length,
      inventory: totalStock,
      orders: orders.length,
      customers: accounts.length,
      news: newsList.length,
      reviews: reviews.length,
      messages: customerMessagesCount,
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
      outOfStock: products.filter((p) => p.stock <= 0).length,
      revenueCompleted,
    };
  }, [products, orders, accounts, newsList, reviews, chatMessages]);

  const currentMenuMeta = useMemo(
    () =>
      ADMIN_MENU_ITEMS.find((m) => m.key === activeMenu) ?? ADMIN_MENU_ITEMS[0],
    [activeMenu]
  );

  // #region Handlers: Sản phẩm
  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.brand ?? '').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const handleEditProduct = (item: ProductItem) => {
    const raw = item as unknown as Record<string, unknown>;
    const firstImg =
      Array.isArray(raw.images) && typeof raw.images[0] === 'string'
        ? raw.images[0]
        : typeof raw.imageUrl === 'string'
        ? raw.imageUrl
        : '';

    setActiveMenu('products');
    setProductForm({
      id: item.id,
      code: item.code,
      name: item.name,
      price: String(item.price),
      originalPrice: item.originalPrice ? String(item.originalPrice) : '',
      discountPercent: item.discountPercent ? String(item.discountPercent) : '',
      stock: String(item.stock),
      categoryCode: item.categoryCode ?? 'MH',
      brand: item.brand ?? 'HappyStore',
      ageGroup: item.ageGroup ?? '3-6',
      isNew: Boolean(item.isNew),
      isHot: Boolean(item.isHot),
      promoTag: item.promoTag ?? '',
      imageUrl: firstImg,
    });
    setProductError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProduct = (e: FormEvent) => {
    e.preventDefault();
    setProductError('');

    const code = productForm.code.trim().toUpperCase();
    const name = productForm.name.trim();
    const price = Number(productForm.price);
    const stock = Number(productForm.stock);

    if (!code || !name) {
      setProductError('Vui lòng nhập đầy đủ mã sản phẩm và tên sản phẩm.');
      return;
    }
    if (Number.isNaN(price) || price <= 0) {
      setProductError('Giá bán phải lớn hơn 0.');
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setProductError('Số lượng kho phải từ 0 trở lên.');
      return;
    }

    const originalPrice = productForm.originalPrice
      ? Number(productForm.originalPrice)
      : undefined;
    const discountPercent = productForm.discountPercent
      ? Number(productForm.discountPercent)
      : undefined;

    const payload: ProductItem = {
      id: productForm.id ?? `sp_${Date.now()}`,
      code,
      name,
      price,
      originalPrice:
        originalPrice && !Number.isNaN(originalPrice) ? originalPrice : undefined,
      discountPercent:
        discountPercent && !Number.isNaN(discountPercent)
          ? discountPercent
          : undefined,
      stock: Math.floor(stock),
      categoryCode: productForm.categoryCode.trim().toUpperCase() || undefined,
      brand: productForm.brand.trim() || undefined,
      ageGroup: (productForm.ageGroup as ProductItem['ageGroup']) || undefined,
      isNew: productForm.isNew,
      isHot: productForm.isHot,
      promoTag: productForm.promoTag.trim() || undefined,
      images: productForm.imageUrl.trim()
        ? [productForm.imageUrl.trim()]
        : undefined,
    };

    if (productForm.id !== null) {
      handleUpdateProductItem(payload);
      setBannerNotice(`Đã cập nhật sản phẩm ${payload.code} - ${payload.name}.`);
    } else {
      handleAddProductItem(payload);
      setBannerNotice(`Đã đăng bán sản phẩm mới ${payload.code} - ${payload.name}.`);
    }

    setProductForm(EMPTY_PRODUCT_FORM);
  };
  // #endregion

  // #region Handlers: Kho hàng
  const inventoryItems = useMemo(() => {
    return products.filter((p) => {
      if (stockFilter === 'low') return p.stock > 0 && p.stock <= 5;
      if (stockFilter === 'out') return p.stock <= 0;
      return true;
    });
  }, [products, stockFilter]);

  const handleAdjustStock = (item: ProductItem, nextStockRaw: number) => {
    const safeStock = Math.max(0, Math.floor(nextStockRaw));
    handleUpdateProductItem({ ...item, stock: safeStock });
    setStockDrafts((prev) => ({ ...prev, [String(item.id)]: String(safeStock) }));
    setBannerNotice(
      `Đã cập nhật tồn kho ${item.code} thành ${safeStock} sản phẩm.`
    );
  };
  // #endregion

  // #region Handlers: Đơn hàng
  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    const next = orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    setOrders(next);
    saveOrders(next);
    setBannerNotice(`Đã cập nhật trạng thái đơn hàng #${orderId}.`);
  };
  // #endregion

  // #region Handlers: Tài khoản khách hàng
  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q)
    );
  }, [accounts, accountSearch]);

  const toggleAccountRole = (acc: ManagedAccount) => {
    if (acc.email === 'admin@happystore.vn') return;
    const nextRole: UserRole = acc.role === 'admin' ? 'customer' : 'admin';
    const next = accounts.map((a) =>
      a.id === acc.id ? { ...a, role: nextRole } : a
    );
    setAccounts(next);
    saveAccounts(next);
    setBannerNotice(
      `Đã đổi quyền tài khoản ${acc.email} thành ${
        nextRole === 'admin' ? 'Quản trị viên' : 'Khách hàng'
      }.`
    );
  };

  const toggleAccountLock = (acc: ManagedAccount) => {
    if (acc.email === 'admin@happystore.vn') return;
    const next = accounts.map((a) =>
      a.id === acc.id ? { ...a, locked: !a.locked } : a
    );
    setAccounts(next);
    saveAccounts(next);
    setBannerNotice(
      `${!acc.locked ? 'Đã khóa' : 'Đã mở khóa'} tài khoản ${acc.email}.`
    );
  };
  // #endregion

  // #region Handlers: Tin tức
  const resetNewsForm = () => {
    setEditingNewsId(null);
    setNewsTitle('');
    setNewsCategory('Tin tức cửa hàng');
    setNewsSummary('');
    setNewsContent('');
    setNewsCover('');
    setNewsPublished(true);
  };

  const handleSaveNews = (e: FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsContent.trim()) return;

    const today = new Date().toLocaleDateString('vi-VN');
    let next: NewsArticle[];

    if (editingNewsId) {
      next = newsList.map((n) =>
        n.id === editingNewsId
          ? {
              ...n,
              title: newsTitle.trim(),
              category: newsCategory.trim() || 'Tin tức',
              summary: newsSummary.trim() || newsContent.trim().slice(0, 120),
              content: newsContent.trim(),
              coverImage: newsCover.trim() || undefined,
              published: newsPublished,
            }
          : n
      );
      setBannerNotice(`Đã cập nhật bài viết "${newsTitle.trim()}".`);
    } else {
      const created: NewsArticle = {
        id: `news_${Date.now()}`,
        title: newsTitle.trim(),
        category: newsCategory.trim() || 'Tin tức',
        summary: newsSummary.trim() || newsContent.trim().slice(0, 120),
        content: newsContent.trim(),
        coverImage: newsCover.trim() || undefined,
        published: newsPublished,
        createdAt: today,
      };
      next = [created, ...newsList];
      setBannerNotice(`Đã đăng bài tin tức mới "${created.title}".`);
    }

    setNewsList(next);
    saveNews(next);
    resetNewsForm();
  };

  const handleEditNews = (article: NewsArticle) => {
    setEditingNewsId(article.id);
    setNewsTitle(article.title);
    setNewsCategory(article.category);
    setNewsSummary(article.summary);
    setNewsContent(article.content);
    setNewsCover(article.coverImage ?? '');
    setNewsPublished(article.published);
  };

  const handleDeleteNews = (id: string) => {
    const next = newsList.filter((n) => n.id !== id);
    setNewsList(next);
    saveNews(next);
    if (editingNewsId === id) resetNewsForm();
    setBannerNotice('Đã xóa bài tin tức.');
  };
  // #endregion

  // #region Handlers: Đánh giá khách hàng
  const visibleReviews = useMemo(() => {
    if (starFilter === 0) return reviews;
    return reviews.filter((r) => Math.round(r.rating) === starFilter);
  }, [reviews, starFilter]);

  const syncReviewStorage = (
    target: ManagedReview,
    mode: 'toggle' | 'delete'
  ) => {
    try {
      const raw = localStorage.getItem(target.storageKey);
      if (raw) {
        const list = JSON.parse(raw) as Array<Record<string, unknown>>;
        if (Array.isArray(list)) {
          const updated =
            mode === 'delete'
              ? list.filter((r) => String(r.id ?? '') !== target.id)
              : list.map((r) =>
                  String(r.id ?? '') === target.id
                    ? { ...r, approved: !target.approved }
                    : r
                );
          localStorage.setItem(target.storageKey, JSON.stringify(updated));
        }
      }
    } catch {
      // Bỏ qua lỗi storage
    }

    setReviews((prev) =>
      mode === 'delete'
        ? prev.filter((r) => r.id !== target.id)
        : prev.map((r) =>
            r.id === target.id ? { ...r, approved: !r.approved } : r
          )
    );
    setBannerNotice(
      mode === 'delete'
        ? 'Đã xóa đánh giá của khách hàng.'
        : 'Đã cập nhật trạng thái hiển thị đánh giá.'
    );
  };
  // #endregion

  // #region Handlers: Phản hồi tin nhắn khách hàng
  const handleSendAdminReply = (e: FormEvent) => {
    e.preventDefault();
    const clean = adminReplyText.trim();
    if (!clean) return;

    const reply: SupportChatMessage = {
      id: `msg_admin_${Date.now()}`,
      sender: 'shop',
      senderName: currentUser?.fullName || 'CSKH HappyStore',
      text: clean,
      createdAt: new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const next = [...chatMessages, reply];
    setChatMessages(next);
    saveSupportMessages(next);
    setAdminReplyText('');
    setBannerNotice(
      'Đã gửi phản hồi trực tiếp tới hộp thoại chat của khách hàng.'
    );
  };
  // #endregion

  return (
    <div className="admin-shell">
      {/* Banner Header */}
      <section className="admin-banner">
        <div>
          <span className="admin-banner__eyebrow">
            HAPPYSTORE ADMIN WORKSPACE
          </span>
          <h1 className="admin-banner__title">{currentMenuMeta.label}</h1>
          <p className="admin-banner__sub">
            {currentMenuMeta.description} • Quản trị viên:{' '}
            <strong>{currentUser?.fullName}</strong> ({currentUser?.email})
          </p>
        </div>

        <div className="admin-banner__actions">
          <button
            type="button"
            className="admin-mini-btn"
            onClick={() => {
              setOrders(readOrders());
              setAccounts(readAccounts());
              setReviews(readAllReviews(products));
              setChatMessages(readSupportMessages());
              setBannerNotice('Đã đồng bộ dữ liệu mới nhất từ cửa hàng.');
            }}
          >
            ↻ Làm mới dữ liệu
          </button>
          <Link to="/products" className="admin-mini-btn admin-mini-btn--dark">
            Xem cửa hàng →
          </Link>
        </div>
      </section>

      {bannerNotice && (
        <div className="review-success" role="status">
          {bannerNotice}
        </div>
      )}

      {/* KPI Tổng quan */}
      <section className="admin-kpi-grid" aria-label="Thống kê nhanh">
        <div className="admin-kpi-card">
          <div className="admin-kpi-card__num">{countsByMenu.products}</div>
          <div className="admin-kpi-card__label">Sản phẩm đăng bán</div>
        </div>
        <div
          className={`admin-kpi-card ${
            countsByMenu.lowStock + countsByMenu.outOfStock > 0
              ? 'admin-kpi-card--warn'
              : ''
          }`}
        >
          <div className="admin-kpi-card__num">{countsByMenu.inventory}</div>
          <div className="admin-kpi-card__label">
            Tồn kho ({countsByMenu.lowStock} sắp hết • {countsByMenu.outOfStock}{' '}
            hết)
          </div>
        </div>
        <div className="admin-kpi-card">
          <div className="admin-kpi-card__num">
            {formatVnd(countsByMenu.revenueCompleted)}
          </div>
          <div className="admin-kpi-card__label">
            Giá trị đơn ({countsByMenu.orders} đơn)
          </div>
        </div>
        <div className="admin-kpi-card">
          <div className="admin-kpi-card__num">{countsByMenu.customers}</div>
          <div className="admin-kpi-card__label">Tài khoản thành viên</div>
        </div>
        <div className="admin-kpi-card">
          <div className="admin-kpi-card__num">{countsByMenu.messages}</div>
          <div className="admin-kpi-card__label">Tin nhắn khách phản hồi</div>
        </div>
      </section>

      {/* Khung chính: Menu chức năng bên trái + Nội dung chức năng bên phải */}
      <div className="admin-workspace">
        <aside className="admin-menu" aria-label="Menu chức năng Admin">
          <div className="admin-menu__header">
            <h2 className="admin-menu__heading">Menu Quản Trị</h2>
            <p className="admin-menu__hint">Chọn chức năng để thao tác</p>
          </div>

          {ADMIN_MENU_ITEMS.map((entry) => {
            const isActive = activeMenu === entry.key;
            const badgeVal = countsByMenu[entry.key];

            return (
              <button
                key={entry.key}
                type="button"
                onClick={() => setActiveMenu(entry.key)}
                className={`admin-menu__item ${
                  isActive ? 'admin-menu__item--active' : ''
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="admin-menu__left">
                  <span className="admin-menu__icon" aria-hidden="true">
                    {entry.icon}
                  </span>
                  <span className="admin-menu__label">{entry.label}</span>
                </span>
                <span className="admin-menu__badge">{badgeVal}</span>
              </button>
            );
          })}
        </aside>

        <div className="admin-content">
          {/* =============================================================== */}
          {/* 1. SẢN PHẨM ĐĂNG BÁN                                            */}
          {/* =============================================================== */}
          {activeMenu === 'products' && (
            <>
              <section className="admin-panel">
                <div className="admin-panel__head">
                  <h2 className="admin-panel__title">
                    {productForm.id !== null
                      ? `Chỉnh Sửa Sản Phẩm (${productForm.code})`
                      : 'Đăng Bán Sản Phẩm Mới'}
                  </h2>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    onClick={() => {
                      handleResetAdminProducts();
                      setBannerNotice(
                        'Đã khôi phục danh sách sản phẩm mặc định.'
                      );
                    }}
                  >
                    Khôi phục mẫu mặc định
                  </button>
                </div>

                <form className="admin-form-grid" onSubmit={handleSaveProduct}>
                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-code">
                      Mã sản phẩm *
                    </label>
                    <input
                      id="adm-p-code"
                      type="text"
                      className="auth-field__input"
                      placeholder="VD: MH015"
                      value={productForm.code}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          code: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-name">
                      Tên sản phẩm *
                    </label>
                    <input
                      id="adm-p-name"
                      type="text"
                      className="auth-field__input"
                      placeholder="Nhập tên đồ chơi"
                      value={productForm.name}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-price">
                      Giá bán (VNĐ) *
                    </label>
                    <input
                      id="adm-p-price"
                      type="number"
                      className="auth-field__input"
                      placeholder="250000"
                      value={productForm.price}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          price: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-stock">
                      Số lượng kho *
                    </label>
                    <input
                      id="adm-p-stock"
                      type="number"
                      className="auth-field__input"
                      value={productForm.stock}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          stock: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-cat">
                      Danh mục
                    </label>
                    <select
                      id="adm-p-cat"
                      className="auth-field__input"
                      value={productForm.categoryCode}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          categoryCode: e.target.value,
                        }))
                      }
                    >
                      <option value="MH">MH - Mô hình &amp; Xe</option>
                      <option value="LG">LG - Lắp ghép &amp; Xếp hình</option>
                      <option value="TT">TT - Đồ chơi trí tuệ</option>
                      <option value="BB">BB - Đồ chơi cho bé</option>
                    </select>
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-brand">
                      Thương hiệu
                    </label>
                    <input
                      id="adm-p-brand"
                      type="text"
                      className="auth-field__input"
                      value={productForm.brand}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          brand: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label
                      className="auth-field__label"
                      htmlFor="adm-p-discount"
                    >
                      Giảm giá (%)
                    </label>
                    <input
                      id="adm-p-discount"
                      type="number"
                      min={0}
                      max={90}
                      className="auth-field__input"
                      placeholder="0 - 90"
                      value={productForm.discountPercent}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          discountPercent: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-img">
                      Link hình ảnh sản phẩm
                    </label>
                    <input
                      id="adm-p-img"
                      type="text"
                      className="auth-field__input"
                      placeholder="https://..."
                      value={productForm.imageUrl}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          imageUrl: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div
                    className="admin-form-full"
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}
                  >
                    <label style={{ display: 'flex', gap: 6, fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={productForm.isNew}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            isNew: e.target.checked,
                          }))
                        }
                      />
                      Gắn nhãn Hàng mới
                    </label>
                    <label style={{ display: 'flex', gap: 6, fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={productForm.isHot}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            isHot: e.target.checked,
                          }))
                        }
                      />
                      Gắn nhãn HOT
                    </label>
                  </div>

                  {productError && (
                    <div className="auth-error admin-form-full" role="alert">
                      {productError}
                    </div>
                  )}

                  <div
                    className="admin-form-full"
                    style={{ display: 'flex', gap: 10 }}
                  >
                    <button
                      type="submit"
                      className="auth-submit"
                      style={{ width: 'auto' }}
                    >
                      {productForm.id !== null
                        ? 'Lưu Cập Nhật Sản Phẩm'
                        : '+ Đăng Bán Sản Phẩm'}
                    </button>
                    {productForm.id !== null && (
                      <button
                        type="button"
                        className="admin-mini-btn"
                        onClick={() => setProductForm(EMPTY_PRODUCT_FORM)}
                      >
                        Hủy sửa
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="admin-panel">
                <div className="admin-panel__head">
                  <h2 className="admin-panel__title">
                    Danh Sách Sản Phẩm Đang Bán ({filteredProducts.length})
                  </h2>
                  <input
                    type="text"
                    className="auth-field__input"
                    style={{ maxWidth: 280 }}
                    placeholder="Tìm mã, tên, thương hiệu..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                  />
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Mã</th>
                        <th>Tên sản phẩm</th>
                        <th>Danh mục</th>
                        <th>Giá bán</th>
                        <th>Ưu đãi</th>
                        <th>Nhãn</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((item) => {
                        const pct = getDiscountPercent(item);
                        return (
                          <tr key={item.id}>
                            <td style={{ fontWeight: 800 }}>{item.code}</td>
                            <td>
                              <Link
                                to={`/products/${item.id}`}
                                style={{ fontWeight: 700, color: '#0f172a' }}
                              >
                                {item.name}
                              </Link>
                            </td>
                            <td>{item.categoryCode ?? '—'}</td>
                            <td style={{ fontWeight: 700 }}>
                              {formatVnd(item.price)}
                            </td>
                            <td>{pct > 0 ? `-${pct}%` : '—'}</td>
                            <td>
                              {item.isNew && (
                                <span className="admin-pill admin-pill--info">
                                  Mới
                                </span>
                              )}{' '}
                              {item.isHot && (
                                <span className="admin-pill admin-pill--warn">
                                  HOT
                                </span>
                              )}
                            </td>
                            <td>
                              <div className="admin-row-actions">
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  onClick={() => handleEditProduct(item)}
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn admin-mini-btn--danger"
                                  onClick={() => {
                                    handleDeleteProductItem(item.id);
                                    setBannerNotice(
                                      `Đã xóa sản phẩm ${item.code}.`
                                    );
                                  }}
                                >
                                  Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* =============================================================== */}
          {/* 2. KHO HÀNG                                                     */}
          {/* =============================================================== */}
          {activeMenu === 'inventory' && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2 className="admin-panel__title">
                  Kiểm Soát Tồn Kho &amp; Nhập Hàng ({inventoryItems.length})
                </h2>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className={`admin-mini-btn ${
                      stockFilter === 'all' ? 'admin-mini-btn--dark' : ''
                    }`}
                    onClick={() => setStockFilter('all')}
                  >
                    Tất cả ({products.length})
                  </button>
                  <button
                    type="button"
                    className={`admin-mini-btn ${
                      stockFilter === 'low' ? 'admin-mini-btn--dark' : ''
                    }`}
                    onClick={() => setStockFilter('low')}
                  >
                    Sắp hết ≤ 5 ({countsByMenu.lowStock})
                  </button>
                  <button
                    type="button"
                    className={`admin-mini-btn ${
                      stockFilter === 'out' ? 'admin-mini-btn--dark' : ''
                    }`}
                    onClick={() => setStockFilter('out')}
                  >
                    Hết hàng ({countsByMenu.outOfStock})
                  </button>
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã SP</th>
                      <th>Tên sản phẩm</th>
                      <th>Tồn hiện tại</th>
                      <th>Trạng thái</th>
                      <th>Nhập / Điều chỉnh nhanh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryItems.map((item) => {
                      const key = String(item.id);
                      const draftVal = stockDrafts[key] ?? String(item.stock);
                      return (
                        <tr key={item.id}>
                          <td style={{ fontWeight: 800 }}>{item.code}</td>
                          <td style={{ fontWeight: 700 }}>{item.name}</td>
                          <td style={{ fontWeight: 900, fontSize: 16 }}>
                            {item.stock}
                          </td>
                          <td>
                            {item.stock <= 0 ? (
                              <span className="admin-pill admin-pill--danger">
                                Hết hàng
                              </span>
                            ) : item.stock <= 5 ? (
                              <span className="admin-pill admin-pill--warn">
                                Sắp hết hàng
                              </span>
                            ) : (
                              <span className="admin-pill admin-pill--ok">
                                Sẵn hàng
                              </span>
                            )}
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-mini-btn"
                                onClick={() =>
                                  handleAdjustStock(item, item.stock - 1)
                                }
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                className="admin-mini-btn"
                                onClick={() =>
                                  handleAdjustStock(item, item.stock + 10)
                                }
                              >
                                +10 nhập kho
                              </button>
                              <input
                                type="number"
                                min={0}
                                aria-label={`Số lượng tồn kho ${item.name}`}
                                value={draftVal}
                                onChange={(e) =>
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                style={{
                                  width: 72,
                                  border: '2px solid #1e293b',
                                  borderRadius: 8,
                                  padding: '3px 6px',
                                  fontWeight: 700,
                                }}
                              />
                              <button
                                type="button"
                                className="admin-mini-btn admin-mini-btn--dark"
                                onClick={() =>
                                  handleAdjustStock(item, Number(draftVal) || 0)
                                }
                              >
                                Lưu
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* 3. QUẢN LÝ ĐƠN HÀNG                                             */}
          {/* =============================================================== */}
          {activeMenu === 'orders' && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2 className="admin-panel__title">
                  Danh Sách Đơn Hàng ({filteredOrders.length})
                </h2>
                <div className="admin-row-actions">
                  {(
                    [
                      ['all', 'Tất cả'],
                      ['pending', 'Chờ xác nhận'],
                      ['shipping', 'Đang giao'],
                      ['completed', 'Hoàn tất'],
                      ['cancelled', 'Đã hủy'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`admin-mini-btn ${
                        orderFilter === key ? 'admin-mini-btn--dark' : ''
                      }`}
                      onClick={() => setOrderFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã đơn</th>
                      <th>Khách nhận</th>
                      <th>Sản phẩm</th>
                      <th>Tổng tiền</th>
                      <th>Trạng thái</th>
                      <th>Cập nhật</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((ord) => (
                      <tr key={ord.id}>
                        <td>
                          <div style={{ fontWeight: 900 }}>#{ord.id}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {ord.createdAt}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 800 }}>
                            {ord.customerName}
                          </div>
                          <div style={{ fontSize: 12 }}>
                            {ord.customerPhone}
                          </div>
                          <div style={{ fontSize: 12, color: '#475569' }}>
                            {ord.customerAddress}
                          </div>
                        </td>
                        <td>
                          {ord.items.map((line, idx) => (
                            <div key={`${ord.id}_${idx}`} style={{ fontSize: 13 }}>
                              <strong>{line.quantity}x</strong> {line.name}
                            </div>
                          ))}
                        </td>
                        <td style={{ fontWeight: 900 }}>
                          {formatVnd(ord.grandTotal)}
                        </td>
                        <td>{renderOrderStatusBadge(ord.status)}</td>
                        <td>
                          <div className="admin-row-actions">
                            {ord.status === 'pending' && (
                              <button
                                type="button"
                                className="admin-mini-btn admin-mini-btn--dark"
                                onClick={() =>
                                  handleUpdateOrderStatus(ord.id, 'shipping')
                                }
                              >
                                Giao hàng
                              </button>
                            )}
                            {ord.status !== 'completed' &&
                              ord.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  onClick={() =>
                                    handleUpdateOrderStatus(ord.id, 'completed')
                                  }
                                >
                                  Hoàn tất
                                </button>
                              )}
                            {ord.status !== 'cancelled' && (
                              <button
                                type="button"
                                className="admin-mini-btn admin-mini-btn--danger"
                                onClick={() =>
                                  handleUpdateOrderStatus(ord.id, 'cancelled')
                                }
                              >
                                Hủy
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* 4. TÀI KHOẢN KHÁCH HÀNG                                         */}
          {/* =============================================================== */}
          {activeMenu === 'customers' && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2 className="admin-panel__title">
                  Danh Sách Tài Khoản Khách Hàng ({filteredAccounts.length})
                </h2>
                <input
                  type="text"
                  className="auth-field__input"
                  style={{ maxWidth: 280 }}
                  placeholder="Tìm tên, email, SĐT..."
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                />
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Họ và tên</th>
                      <th>Email</th>
                      <th>Số điện thoại</th>
                      <th>Địa chỉ</th>
                      <th>Vai trò</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAccounts.map((acc) => {
                      const isRootAdmin = acc.email === 'admin@happystore.vn';
                      return (
                        <tr key={acc.id}>
                          <td style={{ fontWeight: 800 }}>{acc.fullName}</td>
                          <td>{acc.email}</td>
                          <td>{acc.phone}</td>
                          <td>{acc.address || 'Chưa cập nhật'}</td>
                          <td>
                            <span
                              className={`admin-pill ${
                                acc.role === 'admin'
                                  ? 'admin-pill--warn'
                                  : 'admin-pill--info'
                              }`}
                            >
                              {acc.role === 'admin' ? 'Admin' : 'Khách hàng'}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`admin-pill ${
                                acc.locked
                                  ? 'admin-pill--danger'
                                  : 'admin-pill--ok'
                              }`}
                            >
                              {acc.locked ? 'Đang khóa' : 'Hoạt động'}
                            </span>
                          </td>
                          <td>
                            {isRootAdmin ? (
                              <span style={{ fontSize: 12, color: '#64748b' }}>
                                Tài khoản gốc
                              </span>
                            ) : (
                              <div className="admin-row-actions">
                                <button
                                  type="button"
                                  className="admin-mini-btn"
                                  onClick={() => toggleAccountRole(acc)}
                                >
                                  {acc.role === 'admin'
                                    ? 'Hạ quyền khách'
                                    : 'Cấp quyền Admin'}
                                </button>
                                <button
                                  type="button"
                                  className="admin-mini-btn admin-mini-btn--danger"
                                  onClick={() => toggleAccountLock(acc)}
                                >
                                  {acc.locked ? 'Mở khóa' : 'Khóa'}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* 5. QUẢN LÝ TIN TỨC                                              */}
          {/* =============================================================== */}
          {activeMenu === 'news' && (
            <>
              <section className="admin-panel">
                <h2 className="admin-panel__title">
                  {editingNewsId
                    ? 'Chỉnh Sửa Bài Viết Tin Tức'
                    : 'Đăng Tin Tức Mới'}
                </h2>

                <form className="admin-form-grid" onSubmit={handleSaveNews}>
                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-n-title">
                      Tiêu đề bài viết *
                    </label>
                    <input
                      id="adm-n-title"
                      type="text"
                      className="auth-field__input"
                      placeholder="Nhập tiêu đề tin tức / khuyến mãi"
                      value={newsTitle}
                      onChange={(e) => setNewsTitle(e.target.value)}
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-n-cat">
                      Chuyên mục
                    </label>
                    <input
                      id="adm-n-cat"
                      type="text"
                      className="auth-field__input"
                      value={newsCategory}
                      onChange={(e) => setNewsCategory(e.target.value)}
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-n-cover">
                      Ảnh bìa (URL)
                    </label>
                    <input
                      id="adm-n-cover"
                      type="text"
                      className="auth-field__input"
                      placeholder="https://..."
                      value={newsCover}
                      onChange={(e) => setNewsCover(e.target.value)}
                    />
                  </div>

                  <div className="auth-field admin-form-full">
                    <label
                      className="auth-field__label"
                      htmlFor="adm-n-summary"
                    >
                      Tóm tắt ngắn
                    </label>
                    <input
                      id="adm-n-summary"
                      type="text"
                      className="auth-field__input"
                      placeholder="Mô tả ngắn hiển thị ngoài danh sách tin"
                      value={newsSummary}
                      onChange={(e) => setNewsSummary(e.target.value)}
                    />
                  </div>

                  <div className="auth-field admin-form-full">
                    <label
                      className="auth-field__label"
                      htmlFor="adm-n-content"
                    >
                      Nội dung chi tiết *
                    </label>
                    <textarea
                      id="adm-n-content"
                      rows={4}
                      className="admin-textarea"
                      placeholder="Nhập nội dung bài viết..."
                      value={newsContent}
                      onChange={(e) => setNewsContent(e.target.value)}
                    />
                  </div>

                  <div className="admin-form-full">
                    <label style={{ display: 'flex', gap: 6, fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={newsPublished}
                        onChange={(e) => setNewsPublished(e.target.checked)}
                      />
                      Xuất bản công khai ngay
                    </label>
                  </div>

                  <div
                    className="admin-form-full"
                    style={{ display: 'flex', gap: 10 }}
                  >
                    <button
                      type="submit"
                      className="auth-submit"
                      style={{ width: 'auto' }}
                    >
                      {editingNewsId ? 'Lưu Bài Viết' : '+ Đăng Tin Tức'}
                    </button>
                    {editingNewsId && (
                      <button
                        type="button"
                        className="admin-mini-btn"
                        onClick={resetNewsForm}
                      >
                        Hủy sửa
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="admin-panel">
                <h2 className="admin-panel__title">
                  Danh Sách Tin Tức ({newsList.length})
                </h2>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Tiêu đề</th>
                        <th>Chuyên mục</th>
                        <th>Ngày đăng</th>
                        <th>Trạng thái</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {newsList.map((article) => (
                        <tr key={article.id}>
                          <td>
                            <div style={{ fontWeight: 800 }}>
                              {article.title}
                            </div>
                            <div style={{ fontSize: 12, color: '#475569' }}>
                              {article.summary}
                            </div>
                          </td>
                          <td>{article.category}</td>
                          <td>{article.createdAt}</td>
                          <td>
                            <span
                              className={`admin-pill ${
                                article.published
                                  ? 'admin-pill--ok'
                                  : 'admin-pill--warn'
                              }`}
                            >
                              {article.published ? 'Đang hiển thị' : 'Bản nháp'}
                            </span>
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-mini-btn"
                                onClick={() => handleEditNews(article)}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="admin-mini-btn admin-mini-btn--danger"
                                onClick={() => handleDeleteNews(article.id)}
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* =============================================================== */}
          {/* 6. QUẢN LÝ ĐÁNH GIÁ CỦA KHÁCH HÀNG                              */}
          {/* =============================================================== */}
          {activeMenu === 'reviews' && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2 className="admin-panel__title">
                  Đánh Giá Sản Phẩm Từ Khách Hàng ({visibleReviews.length})
                </h2>
                <div className="admin-row-actions">
                  {[0, 5, 4, 3, 2, 1].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`admin-mini-btn ${
                        starFilter === star ? 'admin-mini-btn--dark' : ''
                      }`}
                      onClick={() => setStarFilter(star)}
                    >
                      {star === 0 ? 'Tất cả sao' : `${star} ★`}
                    </button>
                  ))}
                </div>
              </div>

              {visibleReviews.length === 0 ? (
                <p style={{ margin: 0, color: '#475569' }}>
                  Chưa có đánh giá nào khớp bộ lọc hiện tại. Khách hàng gửi đánh
                  giá trong trang chi tiết sản phẩm sẽ tự động hiển thị tại đây.
                </p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th>Khách hàng</th>
                        <th>Số sao</th>
                        <th>Nội dung nhận xét</th>
                        <th>Hiển thị</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleReviews.map((rev) => (
                        <tr key={rev.id}>
                          <td>
                            <Link
                              to={`/products/${rev.productId}`}
                              style={{ fontWeight: 700, color: '#0f172a' }}
                            >
                              {rev.productName}
                            </Link>
                          </td>
                          <td style={{ fontWeight: 700 }}>{rev.authorName}</td>
                          <td style={{ fontWeight: 800, color: '#d97706' }}>
                            {'★'.repeat(Math.max(1, Math.min(5, rev.rating)))}
                          </td>
                          <td>{rev.comment}</td>
                          <td>
                            <span
                              className={`admin-pill ${
                                rev.approved
                                  ? 'admin-pill--ok'
                                  : 'admin-pill--warn'
                              }`}
                            >
                              {rev.approved ? 'Công khai' : 'Đang ẩn'}
                            </span>
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-mini-btn"
                                onClick={() => syncReviewStorage(rev, 'toggle')}
                              >
                                {rev.approved ? 'Ẩn bớt' : 'Duyệt hiện'}
                              </button>
                              <button
                                type="button"
                                className="admin-mini-btn admin-mini-btn--danger"
                                onClick={() => syncReviewStorage(rev, 'delete')}
                              >
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* =============================================================== */}
          {/* 7. TIN NHẮN PHẢN HỒI KHI KHÁCH NHẮN TIN CHO SHOP                */}
          {/* =============================================================== */}
          {activeMenu === 'messages' && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2 className="admin-panel__title">
                  Hộp Thư Phản Hồi Từ Khách Hàng ({countsByMenu.messages} tin
                  nhắn)
                </h2>
                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={() => setChatMessages(readSupportMessages())}
                >
                  ↻ Tải tin nhắn mới
                </button>
              </div>

              <div className="admin-chat-box">
                {chatMessages.length === 0 ? (
                  <p style={{ margin: 0, color: '#475569' }}>
                    Chưa có tin nhắn nào từ nút Liên hệ shop.
                  </p>
                ) : (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`admin-chat-item admin-chat-item--${msg.sender}`}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 12,
                          fontSize: 12,
                          marginBottom: 4,
                        }}
                      >
                        <strong>
                          {msg.sender === 'customer'
                            ? 'Khách hàng: '
                            : 'Shop: '}
                          {msg.senderName}
                        </strong>
                        <span>{msg.createdAt}</span>
                      </div>
                      {msg.topic && (
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            marginBottom: 4,
                            color: '#1e293b',
                          }}
                        >
                          Chủ đề: {msg.topic}
                        </div>
                      )}
                      <div style={{ fontSize: 14, lineHeight: 1.45 }}>
                        {msg.text}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleSendAdminReply}
                style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
              >
                <input
                  type="text"
                  className="auth-field__input"
                  style={{ flex: 1, minWidth: 240 }}
                  placeholder="Nhập nội dung Admin trả lời khách hàng..."
                  value={adminReplyText}
                  onChange={(e) => setAdminReplyText(e.target.value)}
                />
                <button
                  type="submit"
                  className="auth-submit"
                  style={{ width: 'auto' }}
                >
                  Gửi Phản Hồi Cho Khách
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
// #endregion