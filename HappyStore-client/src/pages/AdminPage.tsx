// #region Imports & Types
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../components/Layout';
import { AdminBannerManager } from '../components/AdminBannerManager';
import { AdminDiscountManager } from '../components/AdminDiscountManager';
import { ImageLibraryPicker } from '../components/ImageLibraryPicker';
import { getDiscountPercent, type ProductItem } from '../components/ProductCard';
import {
  createProduct,
  deleteProduct,
  getCategories,
  updateProduct,
  type ProductInput,
} from '../services/productService';
import { getAdminBrands, type Brand } from '../services/brandService';
import type { Category } from '../types/api';
import {
  createNews,
  deleteNews,
  getAdminNews,
  updateNews,
  type NewsArticle,
} from '../services/newsService';
import {
  deleteReview,
  getAdminReviews,
  updateReviewApproval,
  type ProductReview,
} from '../services/reviewService';
import {
  getAdminOrders,
  resendOrderReceipt,
  type OrderSummary,
} from '../services/orderService';
import { getErrorMessage } from '../services/api';
import {
  getSupportConversationMessages,
  getSupportConversations,
  mergeSupportMessages,
  sendAdminSupportMessage,
  type SupportConversation,
  type SupportMessage,
} from '../services/supportService';
import './AdminPage.css';

type AdminSectionKey =
  | 'products'
  | 'discounts'
  | 'banners'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'news'
  | 'reviews'
  | 'messages';

type OrderStatus = OrderSummary['status'];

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
  minAge: string;
  maxAge: string;
  isNew: boolean;
  isHot: boolean;
  promoTag: string;
  imageUrl: string;
  images: string[];
  additionalImageUrl: string;
  description: string;
}

const ADMIN_MENU_ITEMS: AdminMenuEntry[] = [
  {
    key: 'products',
    icon: '🧸',
    label: 'Sản phẩm đăng bán',
    description: 'Thêm, sửa, xóa và gắn nhãn sản phẩm',
  },
  {
    key: 'discounts',
    icon: '🏷️',
    label: 'Quản lý giảm giá',
    description: 'Thiết lập %, giá gốc, tag ưu đãi và áp dụng hàng loạt',
  },
  {
    key: 'banners',
    icon: '🖼️',
    label: 'Quản lý banner',
    description: 'Tạo, chỉnh sửa, sắp xếp và liên kết banner với sản phẩm',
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
    label: 'Đơn hàng',
    description: 'Xem các đơn hàng gắn với tài khoản quản trị',
  },
  {
    key: 'customers',
    icon: '👤',
    label: 'Tài khoản khách hàng',
    description: 'Thông tin quản lý vai trò được bảo vệ ở máy chủ',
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

const EMPTY_PRODUCT_FORM: ProductFormState = {
  id: null,
  code: '',
  name: '',
  price: '',
  originalPrice: '',
  discountPercent: '',
  stock: '15',
  categoryCode: 'MH',
  brand: '',
  ageGroup: '3-6',
  minAge: '',
  maxAge: '',
  isNew: true,
  isHot: false,
  promoTag: '',
  imageUrl: '',
  images: [],
  additionalImageUrl: '',
  description: '',
};

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

function isSafeProductImageUrl(value: string): boolean {
  return value.startsWith('/images/') && !value.split('/').includes('..');
}

function toProductInput(product: ProductItem): ProductInput {
  return {
    code: product.code,
    name: product.name,
    categoryCode: product.categoryCode ?? 'MH',
    price: product.price,
    stock: product.stock,
    brand: product.brand,
    originalPrice: product.originalPrice,
    discountPercent: product.discountPercent,
    promoTag: product.promoTag,
    description: product.description,
    isNew: product.isNew,
    isHot: product.isHot,
    ageGroup: product.ageGroup,
    minAge: product.minAge,
    maxAge: product.maxAge,
    images: product.images ?? [],
  };
}

function renderOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'confirmed':
      return <span className="admin-pill admin-pill--info">Đã xác nhận</span>;
    case 'shipping':
      return <span className="admin-pill admin-pill--info">Đang giao</span>;
    case 'done':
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
    refreshProducts,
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
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Array<Pick<Brand, 'id' | 'name'>>>([]);
  const [catalogOptionsLoading, setCatalogOptionsLoading] = useState(true);
  const [catalogOptionsError, setCatalogOptionsError] = useState('');
  const [catalogOptionsReloadKey, setCatalogOptionsReloadKey] = useState(0);
  // #endregion

  // #region State 2: Kho hàng
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  // #endregion

  // #region State 3: Đơn hàng
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [resendingReceiptId, setResendingReceiptId] = useState<number | null>(
    null
  );
  // #endregion

  // #region State 4: Tài khoản khách hàng
  const [savingProduct, setSavingProduct] = useState(false);
  // #endregion

  // #region State 5: Tin tức
  const [newsList, setNewsList] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState('');
  const [newsSaving, setNewsSaving] = useState(false);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState('Tin tức cửa hàng');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsCover, setNewsCover] = useState('');
  const [newsPublished, setNewsPublished] = useState(true);
  // #endregion

  // #region State 6: Đánh giá khách hàng
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState('');
  const [savingReviewId, setSavingReviewId] = useState<number | null>(null);
  const [starFilter, setStarFilter] = useState<number>(0);
  // #endregion

  // #region State 7: Tin nhắn phản hồi khách hàng
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [chatThread, setChatThread] = useState<{
    userId: number;
    messages: SupportMessage[];
  } | null>(null);
  const chatMessages =
    chatThread?.userId === selectedUserId ? chatThread.messages : [];
  const chatLoading =
    selectedUserId !== null && chatThread?.userId !== selectedUserId;
  const [chatError, setChatError] = useState('');
  const [adminReplyText, setAdminReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  // #endregion

  const refreshSupportConversations = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const latest = await getSupportConversations(signal);
        setConversations(latest);
        setSelectedUserId((current) =>
          current && latest.some((conversation) => conversation.userId === current)
            ? current
            : latest[0]?.userId ?? null
        );
        setChatError('');
      } catch (error) {
        if (!signal?.aborted) setChatError(getErrorMessage(error));
      }
    },
    []
  );

  const retryCatalogOptions = () => {
    setCategories([]);
    setBrands([]);
    setCatalogOptionsLoading(true);
    setCatalogOptionsError('');
    setCatalogOptionsReloadKey((key) => key + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getAdminOrders(controller.signal)
      .then((result) => {
        if (active) setOrders(result);
      })
      .catch((error: unknown) => {
        if (active) setOrdersError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.allSettled([
      getAdminNews(controller.signal),
      getAdminReviews(controller.signal),
    ])
      .then(([newsResult, reviewResult]) => {
        if (!active) return;
        if (newsResult.status === 'fulfilled') {
          setNewsList(newsResult.value);
          setNewsError('');
        } else {
          setNewsError(getErrorMessage(newsResult.reason));
        }
        if (reviewResult.status === 'fulfilled') {
          setReviews(reviewResult.value);
          setReviewsError('');
        } else {
          setReviewsError(getErrorMessage(reviewResult.reason));
        }
      })
      .finally(() => {
        if (active) {
          setNewsLoading(false);
          setReviewsLoading(false);
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.allSettled([
      getCategories(controller.signal),
      getAdminBrands(controller.signal),
    ])
      .then(([categoryResult, brandResult]) => {
        if (!active) return;
        const errors: string[] = [];
        if (categoryResult.status === 'fulfilled') {
          setCategories(categoryResult.value);
        } else {
          errors.push(`danh mục: ${getErrorMessage(categoryResult.reason)}`);
        }
        if (brandResult.status === 'fulfilled') {
          setBrands(brandResult.value);
        } else {
          errors.push(`thương hiệu: ${getErrorMessage(brandResult.reason)}`);
        }
        setCatalogOptionsError(errors.join('; '));
      })
      .finally(() => {
        if (active) setCatalogOptionsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [catalogOptionsReloadKey]);

  useEffect(() => {
    if (activeMenu !== 'messages') return;
    let active = true;
    let requestInFlight = false;
    const controller = new AbortController();
    const loadConversations = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const latest = await getSupportConversations(controller.signal);
        if (!active) return;
        setConversations(latest);
        setSelectedUserId((current) =>
          current && latest.some((conversation) => conversation.userId === current)
            ? current
            : latest[0]?.userId ?? null
        );
        setChatError('');
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setChatError(getErrorMessage(error));
        }
      } finally {
        requestInFlight = false;
      }
    };
    void loadConversations();
    const timer = window.setInterval(
      () => void loadConversations(),
      5000
    );
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [activeMenu]);

  useEffect(() => {
    if (activeMenu !== 'messages' || selectedUserId === null) return;

    let active = true;
    let requestInFlight = false;
    const controller = new AbortController();
    const loadMessages = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const latest = await getSupportConversationMessages(
          selectedUserId,
          controller.signal
        );
        if (active) {
          setChatThread((previous) => ({
            userId: selectedUserId,
            messages:
              previous?.userId === selectedUserId
                ? mergeSupportMessages(previous.messages, latest)
                : latest,
          }));
          setChatError('');
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setChatError(getErrorMessage(error));
        }
      } finally {
        requestInFlight = false;
      }
    };

    void loadMessages();
    const timer = window.setInterval(() => void loadMessages(), 3000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [activeMenu, selectedUserId]);

  const countsByMenu = useMemo(() => {
    const customerMessagesCount = conversations.reduce(
      (total, conversation) => total + conversation.messageCount,
      0
    );
    const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const revenueCompleted = orders
      .filter((order) => order.status !== 'cancelled')
      .reduce((sum, order) => sum + order.total, 0);

    const discounted = products.filter(
      (p) =>
        getDiscountPercent(p) > 0 ||
        (typeof p.originalPrice === 'number' && p.originalPrice > p.price) ||
        Boolean(p.promoTag)
    ).length;

    return {
      products: products.length,
      discounts: discounted,
      inventory: totalStock,
      orders: orders.length,
      customers: '—',
      news: newsList.length,
      reviews: reviews.length,
      messages: customerMessagesCount,
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
      outOfStock: products.filter((p) => p.stock <= 0).length,
      revenueCompleted,
    };
  }, [products, orders, newsList, reviews, conversations]);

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
      brand: item.brand ?? '',
      ageGroup: item.ageGroup ?? '3-6',
      minAge: item.minAge == null ? '' : String(item.minAge),
      maxAge: item.maxAge == null ? '' : String(item.maxAge),
      isNew: Boolean(item.isNew),
      isHot: Boolean(item.isHot),
      promoTag: item.promoTag ?? '',
      imageUrl: firstImg,
      images: item.images ?? [],
      additionalImageUrl: '',
      description: item.description ?? '',
    });
    setProductError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setProductError('');

    if (catalogOptionsLoading) {
      setProductError('Vui lòng đợi tải xong danh mục và thương hiệu.');
      return;
    }
    if (categories.length === 0) {
      setProductError('Không có danh mục trong cơ sở dữ liệu để lưu sản phẩm.');
      return;
    }
    if (
      !categories.some(
        (category) =>
          category.code.toUpperCase() ===
          productForm.categoryCode.trim().toUpperCase()
      )
    ) {
      setProductError('Vui lòng chọn danh mục đang có trong cơ sở dữ liệu.');
      return;
    }
    if (
      productForm.brand &&
      !brands.some((brand) => brand.name === productForm.brand)
    ) {
      setProductError('Vui lòng chọn thương hiệu đang có trong cơ sở dữ liệu.');
      return;
    }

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

    if (
      discountPercent !== undefined &&
      (Number.isNaN(discountPercent) || discountPercent < 0 || discountPercent > 99)
    ) {
      setProductError('Phần trăm giảm giá phải từ 0% đến 99%.');
      return;
    }
    if (
      originalPrice !== undefined &&
      (Number.isNaN(originalPrice) || originalPrice < price)
    ) {
      setProductError('Giá gốc phải lớn hơn hoặc bằng giá bán hiện tại.');
      return;
    }

    const payload: ProductInput = {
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
      categoryCode: productForm.categoryCode.trim().toUpperCase() || 'MH',
      brand: productForm.brand.trim() || undefined,
      ageGroup: (productForm.ageGroup as ProductItem['ageGroup']) || undefined,
      minAge: productForm.minAge ? Number(productForm.minAge) : undefined,
      maxAge: productForm.maxAge ? Number(productForm.maxAge) : undefined,
      isNew: productForm.isNew,
      isHot: productForm.isHot,
      promoTag: productForm.promoTag.trim() || undefined,
      description: productForm.description.trim(),
      images: productForm.imageUrl.trim()
        ? [
            productForm.imageUrl.trim(),
            ...productForm.images.filter(
              (image) => image !== productForm.imageUrl.trim()
            ),
          ]
        : productForm.images,
    };

    setSavingProduct(true);
    try {
      if (productForm.id !== null) {
        const id = Number(productForm.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
          throw new Error('Mã sản phẩm không hợp lệ.');
        }
        const updated = await updateProduct(id, payload);
        handleUpdateProductItem(updated);
        setBannerNotice(`Đã cập nhật sản phẩm ${updated.code} - ${updated.name}.`);
      } else {
        const created = await createProduct(payload);
        handleAddProductItem(created);
        setBannerNotice(`Đã đăng bán sản phẩm mới ${created.code} - ${created.name}.`);
      }
      setProductForm(EMPTY_PRODUCT_FORM);
    } catch (error) {
      setProductError(getErrorMessage(error));
    } finally {
      setSavingProduct(false);
    }
  };

  const handleResendReceipt = async (order: OrderSummary) => {
    setOrdersError('');
    setResendingReceiptId(order.id);
    try {
      const result = await resendOrderReceipt(order.id);
      setBannerNotice(
        `Đã gửi lại hóa đơn đơn hàng #${order.id} đến ${result.recipientEmail}.`
      );
    } catch (error) {
      setOrdersError(getErrorMessage(error));
    } finally {
      setResendingReceiptId(null);
    }
  };

  const handleAddAdditionalImage = () => {
    const imageUrl = productForm.additionalImageUrl.trim();
    if (!imageUrl || !isSafeProductImageUrl(imageUrl)) {
      setProductError('Hãy chọn ảnh phụ có sẵn trong thư mục images.');
      return;
    }
    if (productForm.images.length >= 20) {
      setProductError('Mỗi sản phẩm được quản lý tối đa 20 ảnh.');
      return;
    }
    if (productForm.images.includes(imageUrl)) {
      setProductError('Ảnh này đã có trong thư viện sản phẩm.');
      return;
    }

    setProductError('');
    setProductForm((previous) => ({
      ...previous,
      images: [...previous.images, imageUrl],
      additionalImageUrl: '',
    }));
  };

  const handleRemoveProductImage = (imageUrl: string) => {
    setProductForm((previous) => {
      const images = previous.images.filter((image) => image !== imageUrl);
      const imageUrlIsPrimary = previous.imageUrl.trim() === imageUrl;
      return {
        ...previous,
        images,
        imageUrl: imageUrlIsPrimary ? (images[0] ?? '') : previous.imageUrl,
      };
    });
  };

  const handleSetPrimaryImage = (imageUrl: string) => {
    setProductForm((previous) => ({
      ...previous,
      imageUrl,
      images: [
        imageUrl,
        ...previous.images.filter((image) => image !== imageUrl),
      ],
    }));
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

  const handleAdjustStock = async (item: ProductItem, nextStockRaw: number) => {
    const safeStock = Math.max(0, Math.floor(nextStockRaw));
    const id = Number(item.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      setBannerNotice('Mã sản phẩm không hợp lệ.');
      return;
    }
    try {
      const updated = await updateProduct(id, toProductInput({ ...item, stock: safeStock }));
      handleUpdateProductItem(updated);
      setStockDrafts((prev) => ({ ...prev, [String(item.id)]: String(safeStock) }));
      setBannerNotice(`Đã cập nhật tồn kho ${item.code} thành ${safeStock} sản phẩm.`);
    } catch (error) {
      setBannerNotice(getErrorMessage(error));
    }
  };

  const handleRemoveProduct = async (item: ProductItem) => {
    const id = Number(item.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      setProductError('Mã sản phẩm không hợp lệ.');
      return;
    }
    try {
      await deleteProduct(id);
      handleDeleteProductItem(id);
      setBannerNotice(`Đã xóa sản phẩm ${item.code}.`);
    } catch (error) {
      setProductError(getErrorMessage(error));
    }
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

  const refreshAdminData = async () => {
    setOrdersLoading(true);
    setOrdersError('');
    setNewsLoading(true);
    setReviewsLoading(true);
    const [ordersResult, newsResult, reviewsResult] = await Promise.allSettled([
      getAdminOrders(),
      getAdminNews(),
      getAdminReviews(),
    ]);
    if (ordersResult.status === 'fulfilled') {
      setOrders(ordersResult.value);
      handleResetAdminProducts();
    } else {
      setOrdersError(getErrorMessage(ordersResult.reason));
    }
    if (newsResult.status === 'fulfilled') {
      setNewsList(newsResult.value);
      setNewsError('');
    } else {
      setNewsError(getErrorMessage(newsResult.reason));
    }
    if (reviewsResult.status === 'fulfilled') {
      setReviews(reviewsResult.value);
      setReviewsError('');
    } else {
      setReviewsError(getErrorMessage(reviewsResult.reason));
    }
    setOrdersLoading(false);
    setNewsLoading(false);
    setReviewsLoading(false);
    if (
      ordersResult.status === 'fulfilled' &&
      newsResult.status === 'fulfilled' &&
      reviewsResult.status === 'fulfilled'
    ) {
      setBannerNotice('Đã tải dữ liệu mới nhất từ máy chủ.');
    }
  };

  const handleSaveNews = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsContent.trim()) return;

    const input = {
      title: newsTitle.trim(),
      category: newsCategory.trim() || 'Tin tức',
      summary: newsSummary.trim() || newsContent.trim().slice(0, 120),
      content: newsContent.trim(),
      coverImage: newsCover.trim() || null,
      published: newsPublished,
    };
    setNewsSaving(true);
    setNewsError('');
    try {
      const saved = editingNewsId
        ? await updateNews(Number(editingNewsId), input)
        : await createNews(input);
      setNewsList((current) =>
        editingNewsId
          ? current.map((article) =>
              article.id === saved.id ? saved : article
            )
          : [saved, ...current]
      );
      setBannerNotice(
        editingNewsId
          ? `Đã cập nhật bài viết "${saved.title}".`
          : `Đã đăng bài tin tức mới "${saved.title}".`
      );
      resetNewsForm();
    } catch (error) {
      setNewsError(getErrorMessage(error));
    } finally {
      setNewsSaving(false);
    }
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

  const handleDeleteNews = async (id: string) => {
    setNewsError('');
    try {
      await deleteNews(Number(id));
      setNewsList((current) => current.filter((article) => article.id !== id));
      if (editingNewsId === id) resetNewsForm();
      setBannerNotice('Đã xóa bài tin tức.');
    } catch (error) {
      setNewsError(getErrorMessage(error));
    }
  };
  // #endregion

  // #region Handlers: Đánh giá khách hàng
  const visibleReviews = useMemo(() => {
    if (starFilter === 0) return reviews;
    return reviews.filter((r) => Math.round(r.rating) === starFilter);
  }, [reviews, starFilter]);

  const syncReview = async (
    target: ProductReview,
    mode: 'toggle' | 'delete'
  ) => {
    setSavingReviewId(target.id);
    setReviewsError('');
    try {
      if (mode === 'delete') {
        await deleteReview(target.id);
        setReviews((current) =>
          current.filter((review) => review.id !== target.id)
        );
        setBannerNotice('Đã xóa đánh giá của khách hàng.');
      } else {
        const updated = await updateReviewApproval(
          target.id,
          !target.approved
        );
        setReviews((current) =>
          current.map((review) =>
            review.id === target.id ? updated : review
          )
        );
        setBannerNotice('Đã cập nhật trạng thái hiển thị đánh giá.');
      }
    } catch (error) {
      setReviewsError(getErrorMessage(error));
    } finally {
      setSavingReviewId(null);
    }
  };
  // #endregion

  // #region Handlers: Phản hồi tin nhắn khách hàng
  const handleSendAdminReply = async (e: FormEvent) => {
    e.preventDefault();
    const clean = adminReplyText.trim();
    if (!clean || selectedUserId === null) return;

    setReplying(true);
    setChatError('');
    try {
      const result = await sendAdminSupportMessage(selectedUserId, clean);
      setChatThread((previous) => {
        const previousMessages =
          previous?.userId === selectedUserId ? previous.messages : [];
        return {
          userId: selectedUserId,
          messages: mergeSupportMessages(previousMessages, [result.message]),
        };
      });
      setAdminReplyText('');
      setBannerNotice(
        result.emailNotification === 'sent'
          ? 'Đã lưu phản hồi và gửi email thông báo cho khách hàng.'
          : result.emailNotification === 'failed'
            ? 'Đã lưu phản hồi nhưng email thông báo bị lỗi; khách vẫn thấy tin nhắn khi đăng nhập.'
            : 'Đã lưu phản hồi; SMTP chưa được cấu hình, khách vẫn thấy tin nhắn khi đăng nhập.'
      );
      void refreshSupportConversations();
    } catch (error) {
      setChatError(getErrorMessage(error));
    } finally {
      setReplying(false);
    }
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
            onClick={() => void refreshAdminData()}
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
            const badgeVal =
              entry.key === 'banners' ? null : countsByMenu[entry.key];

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
                {badgeVal !== null && (
                  <span className="admin-menu__badge">{badgeVal}</span>
                )}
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
                        '                        Đã tải lại danh sách sản phẩm từ máy chủ.'
                      );
                    }}
                  >
                    Tải lại danh sách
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
                      disabled={catalogOptionsLoading || categories.length === 0}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          categoryCode: e.target.value,
                        }))
                      }
                    >
                      {catalogOptionsLoading && (
                        <option value="">Đang tải danh mục...</option>
                      )}
                      {!catalogOptionsLoading && categories.length === 0 && (
                        <option value="">Không có danh mục</option>
                      )}
                      {categories.map((category) => (
                        <option key={category.id} value={category.code}>
                          {category.code} - {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-brand">
                      Thương hiệu
                    </label>
                    <select
                      id="adm-p-brand"
                      className="auth-field__input"
                      value={productForm.brand}
                      disabled={catalogOptionsLoading}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          brand: e.target.value,
                        }))
                      }
                    >
                      <option value="">Không chọn thương hiệu</option>
                      {productForm.brand &&
                        !brands.some((brand) => brand.name === productForm.brand) && (
                          <option value={productForm.brand}>
                            {productForm.brand} (đang gắn với sản phẩm)
                          </option>
                        )}
                      {brands.map((brand) => (
                        <option key={brand.id} value={brand.name}>
                          {brand.name}
                        </option>
                      ))}
                    </select>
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
                    <label className="auth-field__label" htmlFor="adm-p-original">
                      Giá gốc (VNĐ)
                    </label>
                    <input
                      id="adm-p-original"
                      type="number"
                      min={0}
                      className="auth-field__input"
                      value={productForm.originalPrice}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          originalPrice: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-age">
                      Độ tuổi phù hợp
                    </label>
                    <select
                      id="adm-p-age"
                      className="auth-field__input"
                      value={productForm.ageGroup}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          ageGroup: e.target.value,
                        }))
                      }
                    >
                      <option value="1-3">1-3 tuổi</option>
                      <option value="3-6">3-6 tuổi</option>
                      <option value="6-12">6-12 tuổi</option>
                      <option value="12+">12 tuổi trở lên</option>
                    </select>
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-min-age">
                      Tuổi tối thiểu
                    </label>
                    <input
                      id="adm-p-min-age"
                      type="number"
                      min={0}
                      max={255}
                      className="auth-field__input"
                      value={productForm.minAge}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          minAge: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="adm-p-max-age">
                      Tuổi tối đa
                    </label>
                    <input
                      id="adm-p-max-age"
                      type="number"
                      min={0}
                      max={255}
                      className="auth-field__input"
                      value={productForm.maxAge}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          maxAge: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="auth-field">
                    <ImageLibraryPicker
                      label="Ảnh sản phẩm chính"
                      value={productForm.imageUrl}
                      onChange={(imageUrl) =>
                        imageUrl
                          ? handleSetPrimaryImage(imageUrl)
                          : setProductForm((previous) => {
                              const images = previous.images.filter(
                                (image) => image !== previous.imageUrl.trim()
                              );
                              return {
                                ...previous,
                                imageUrl: images[0] ?? '',
                                images,
                              };
                            })
                      }
                    />
                  </div>

                  <div className="auth-field admin-form-full admin-product-gallery">
                    <label className="auth-field__label">
                      Ảnh hiển thị trong trang chi tiết sản phẩm
                    </label>
                    <div className="admin-product-gallery__add">
                      <ImageLibraryPicker
                        label="Chọn ảnh phụ"
                        value={productForm.additionalImageUrl}
                        onChange={(imageUrl) =>
                          setProductForm((previous) => ({
                            ...previous,
                            additionalImageUrl: imageUrl,
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="admin-mini-btn admin-mini-btn--dark"
                        onClick={handleAddAdditionalImage}
                      >
                        Thêm ảnh phụ
                      </button>
                    </div>
                    <div className="admin-product-gallery__list">
                      {productForm.images.map((image, index) => (
                        <div
                          key={`${image}-${index}`}
                          className="admin-product-gallery__item"
                        >
                          <img src={image} alt={`Ảnh sản phẩm ${index + 1}`} />
                          <span>
                            {image === productForm.imageUrl.trim()
                              ? 'Ảnh chính'
                              : `Ảnh phụ ${index}`}
                          </span>
                          {image !== productForm.imageUrl.trim() && (
                            <button
                              type="button"
                              className="admin-mini-btn"
                              onClick={() => handleSetPrimaryImage(image)}
                            >
                              Đặt làm ảnh chính
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-mini-btn admin-mini-btn--danger"
                            onClick={() => handleRemoveProductImage(image)}
                            aria-label={`Xóa ảnh ${index + 1}`}
                          >
                            Xóa ảnh
                          </button>
                        </div>
                      ))}
                      {productForm.images.length === 0 &&
                        productForm.imageUrl.trim() && (
                          <div className="admin-product-gallery__item">
                            <img
                              src={productForm.imageUrl.trim()}
                              alt="Ảnh chính sản phẩm"
                            />
                            <span>Ảnh chính (chưa lưu)</span>
                          </div>
                        )}
                      {productForm.images.length === 0 &&
                        !productForm.imageUrl.trim() && (
                          <p>Chưa có ảnh. Thêm URL ảnh để hiển thị thư viện.</p>
                        )}
                    </div>
                  </div>

                  <div className="auth-field admin-form-full">
                    <label className="auth-field__label" htmlFor="adm-p-description">
                      Mô tả sản phẩm
                    </label>
                    <textarea
                      id="adm-p-description"
                      rows={4}
                      className="auth-field__input"
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          description: e.target.value,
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
                  {catalogOptionsError && (
                    <div className="auth-error admin-form-full" role="alert">
                      Không tải được {catalogOptionsError}.{' '}
                      <button
                        type="button"
                        className="admin-mini-btn"
                        onClick={retryCatalogOptions}
                      >
                        Thử lại
                      </button>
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
                      disabled={savingProduct}
                    >
                      {savingProduct
                        ? 'Đang lưu...'
                        : productForm.id !== null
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
                                  onClick={() => void handleRemoveProduct(item)}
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

          {activeMenu === 'banners' && <AdminBannerManager products={products} />}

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
          {/* 1b. QUẢN LÝ GIẢM GIÁ */}
          {activeMenu === 'discounts' && (
            <AdminDiscountManager
              products={products}
              onChanged={refreshProducts}
              onNotice={setBannerNotice}
            />
          )}
          {/* =============================================================== */}
          {/* 3. QUẢN LÝ ĐƠN HÀNG                                             */}
          {/* =============================================================== */}
          {activeMenu === 'orders' && (
            <section className="admin-panel">
              <div className="admin-panel__head">
                <h2 className="admin-panel__title">
                  Quản lý đơn hàng ({orders.length})
                </h2>
              </div>

              {ordersLoading && <p role="status">Đang tải đơn hàng...</p>}
              {!ordersLoading && ordersError && (
                <p className="auth-error" role="alert">{ordersError}</p>
              )}
              {!ordersLoading && !ordersError && orders.length === 0 && (
                <p>Tài khoản này chưa có đơn hàng.</p>
              )}
              {!ordersLoading && !ordersError && orders.length > 0 && (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Mã đơn</th>
                        <th>Khách hàng</th>
                        <th>Ngày đặt</th>
                        <th>Tổng tiền</th>
                        <th>Trạng thái</th>
                        <th>Chi tiết</th>
                        <th>Hóa đơn email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td style={{ fontWeight: 900 }}>#{order.id}</td>
                          <td>
                            <strong>{order.customerName || 'Khách hàng'}</strong>
                            <br />
                            <small>{order.customerEmail || 'Không có email'}</small>
                          </td>
                          <td>{order.createdAt}</td>
                          <td style={{ fontWeight: 900 }}>{formatVnd(order.total)}</td>
                          <td>{renderOrderStatusBadge(order.status)}</td>
                          <td>
                            <Link to={`/orders/${order.id}`}>Xem đơn hàng</Link>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="admin-mini-btn admin-mini-btn--dark"
                              disabled={
                                !order.customerEmail ||
                                resendingReceiptId === order.id
                              }
                              onClick={() => void handleResendReceipt(order)}
                            >
                              {resendingReceiptId === order.id
                                ? 'Đang gửi...'
                                : 'Gửi hóa đơn'}
                            </button>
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
          {/* 4. TÀI KHOẢN KHÁCH HÀNG                                         */}
          {/* =============================================================== */}
          {activeMenu === 'customers' && (
            <section className="admin-panel">
              <h2 className="admin-panel__title">Quản lý tài khoản</h2>
              <p>
                Danh sách tài khoản, thay đổi vai trò và khóa tài khoản hiện
                chưa được cung cấp qua API. Quyền quản trị được cấp an toàn ở
                phía máy chủ bằng lệnh tạo quản trị viên; không thể thay đổi
                vai trò từ trình duyệt.
              </p>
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
                    <ImageLibraryPicker
                      label="Ảnh bìa tin tức"
                      value={newsCover}
                      onChange={setNewsCover}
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
                      disabled={newsSaving}
                    >
                      {newsSaving
                        ? 'Đang lưu...'
                        : editingNewsId
                        ? 'Lưu Bài Viết'
                        : '+ Đăng Tin Tức'}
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
                {newsError && <p className="auth-error" role="alert">{newsError}</p>}
                {newsLoading ? (
                  <p role="status">Đang tải tin tức...</p>
                ) : newsList.length === 0 ? (
                  <p>Chưa có bài viết nào trên máy chủ.</p>
                ) : (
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
                          <td>
                            {Number.isNaN(Date.parse(article.createdAt))
                              ? article.createdAt
                              : new Date(article.createdAt).toLocaleDateString('vi-VN')}
                          </td>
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
                )}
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

              {reviewsError && <p className="auth-error" role="alert">{reviewsError}</p>}
              {reviewsLoading ? (
                <p role="status">Đang tải đánh giá...</p>
              ) : visibleReviews.length === 0 ? (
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
                                onClick={() => void syncReview(rev, 'toggle')}
                                disabled={savingReviewId === rev.id}
                              >
                                {rev.approved ? 'Ẩn bớt' : 'Duyệt hiện'}
                              </button>
                              <button
                                type="button"
                                className="admin-mini-btn admin-mini-btn--danger"
                                onClick={() => void syncReview(rev, 'delete')}
                                disabled={savingReviewId === rev.id}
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
                  Hội thoại hỗ trợ ({conversations.length} khách hàng)
                </h2>
                <button
                  type="button"
                  className="admin-mini-btn"
                  onClick={() => void refreshSupportConversations()}
                >
                  ↻ Làm mới
                </button>
              </div>
              {chatError && (
                <p className="admin-chat-error" role="alert">
                  {chatError}
                </p>
              )}
              <div className="admin-chat-layout">
                <aside className="admin-chat-conversations" aria-label="Danh sách hội thoại">
                  {conversations.length === 0 ? (
                    <p className="admin-chat-empty">
                      Chưa có tin nhắn hỗ trợ từ khách hàng.
                    </p>
                  ) : (
                    conversations.map((conversation) => (
                      <button
                        key={conversation.userId}
                        type="button"
                        className={`admin-chat-conversation ${
                          selectedUserId === conversation.userId
                            ? 'admin-chat-conversation--active'
                            : ''
                        }`}
                        onClick={() => setSelectedUserId(conversation.userId)}
                      >
                        <strong>{conversation.customerName}</strong>
                        <span>{conversation.customerEmail}</span>
                        <span className="admin-chat-conversation__latest">
                          {conversation.latestSenderRole === 'admin'
                            ? 'Shop: '
                            : ''}
                          {conversation.latestMessage}
                        </span>
                      </button>
                    ))
                  )}
                </aside>

                <div className="admin-chat-thread">
                  {selectedUserId === null ? (
                    <p className="admin-chat-empty">
                      Chọn một hội thoại để xem lịch sử và trả lời.
                    </p>
                  ) : (
                    <>
                      <div className="admin-chat-box" aria-live="polite">
                        {chatLoading && chatMessages.length === 0 ? (
                          <p className="admin-chat-empty">
                            Đang tải lịch sử trò chuyện...
                          </p>
                        ) : (
                          chatMessages.map((message) => (
                            <div
                              key={message.id}
                              className={`admin-chat-item admin-chat-item--${
                                message.senderRole === 'customer'
                                  ? 'customer'
                                  : 'shop'
                              }`}
                            >
                              <div className="admin-chat-item__meta">
                                <strong>
                                  {message.senderRole === 'customer'
                                    ? 'Khách hàng'
                                    : currentUser?.fullName || 'Quản trị viên'}
                                </strong>
                                <time dateTime={message.createdAt}>
                                  {new Date(message.createdAt).toLocaleString(
                                    'vi-VN',
                                    {
                                      day: '2-digit',
                                      month: '2-digit',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    }
                                  )}
                                </time>
                              </div>
                              {message.topic && (
                                <div className="admin-chat-item__topic">
                                  Chủ đề: {message.topic}
                                </div>
                              )}
                              <div className="admin-chat-item__text">
                                {message.text}
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <form
                        onSubmit={handleSendAdminReply}
                        className="admin-chat-reply"
                      >
                        <textarea
                          className="auth-field__input"
                          placeholder="Nhập phản hồi cho khách hàng..."
                          maxLength={4000}
                          rows={3}
                          value={adminReplyText}
                          onChange={(event) =>
                            setAdminReplyText(event.target.value)
                          }
                        />
                        <button
                          type="submit"
                          className="auth-submit"
                          disabled={replying || !adminReplyText.trim()}
                        >
                          {replying ? 'Đang gửi...' : 'Gửi phản hồi'}
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
// #endregion