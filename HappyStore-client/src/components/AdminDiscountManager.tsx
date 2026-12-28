import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { ProductItem } from './ProductCard';
import { getErrorMessage } from '../services/api';
import {
  createDiscount,
  deleteDiscount,
  getAdminDiscounts,
  setDiscountStatus,
  updateDiscount,
  type DiscountInput,
  type DiscountRecord,
  type DiscountType,
} from '../services/discountService';

interface AdminDiscountManagerProps {
  products: ProductItem[];
  onChanged: () => Promise<void> | void;
  onNotice: (message: string) => void;
}

interface DiscountFormState {
  id: number | null;
  productId: string;
  name: string;
  discountType: DiscountType;
  discountValue: string;
  promoTag: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  note: string;
}

const EMPTY_FORM: DiscountFormState = {
  id: null,
  productId: '',
  name: '',
  discountType: 'percent',
  discountValue: '20',
  promoTag: 'Ưu đãi hot',
  startsAt: '',
  endsAt: '',
  isActive: true,
  note: '',
};

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminDiscountManager({
  products,
  onChanged,
  onNotice,
}: AdminDiscountManagerProps) {
  const [discounts, setDiscounts] = useState<DiscountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<DiscountFormState>(EMPTY_FORM);

  const loadDiscounts = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const rows = await getAdminDiscounts(signal);
      if (!signal?.aborted) setDiscounts(rows);
    } catch (err) {
      if (!signal?.aborted) setError(getErrorMessage(err));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadDiscounts(controller.signal);
    return () => controller.abort();
  }, [loadDiscounts]);

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === form.productId) ?? null,
    [products, form.productId]
  );

  const previewBasePrice = useMemo(() => {
    if (!selectedProduct) return 0;
    return typeof selectedProduct.originalPrice === 'number' &&
      selectedProduct.originalPrice > selectedProduct.price
      ? selectedProduct.originalPrice
      : selectedProduct.price;
  }, [selectedProduct]);

  const previewSalePrice = useMemo(() => {
    const val = Math.round(Number(form.discountValue));
    if (!previewBasePrice || Number.isNaN(val) || val <= 0) return previewBasePrice;
    if (form.discountType === 'percent') {
      if (val > 99) return previewBasePrice;
      return Math.max(0, Math.round((previewBasePrice * (100 - val)) / 100));
    }
    return Math.max(0, previewBasePrice - val);
  }, [previewBasePrice, form.discountType, form.discountValue]);

  const visibleDiscounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return discounts.filter((d) => {
      if (filter === 'active' && !d.isActive) return false;
      if (filter === 'inactive' && d.isActive) return false;
      if (!q) return true;
      return (
        d.productCode.toLowerCase().includes(q) ||
        d.productName.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.promoTag.toLowerCase().includes(q)
      );
    });
  }, [discounts, filter, search]);

  const activeCount = useMemo(
    () => discounts.filter((d) => d.isActive).length,
    [discounts]
  );

  const handleEdit = (item: DiscountRecord) => {
    setForm({
      id: item.id,
      productId: String(item.productId),
      name: item.name,
      discountType: item.discountType,
      discountValue: String(item.discountValue),
      promoTag: item.promoTag,
      startsAt: toDateTimeLocal(item.startsAt),
      endsAt: toDateTimeLocal(item.endsAt),
      isActive: item.isActive,
      note: item.note,
    });
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const productId = Number(form.productId);
    const discountValue = Math.round(Number(form.discountValue));
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      setError('Vui lòng chọn sản phẩm.');
      return;
    }
    if (Number.isNaN(discountValue) || discountValue <= 0) {
      setError('Giá trị giảm phải lớn hơn 0.');
      return;
    }
    if (form.discountType === 'percent' && discountValue > 99) {
      setError('Phần trăm giảm phải từ 1% đến 99%.');
      return;
    }
    if (
      form.discountType === 'fixed' &&
      previewBasePrice > 0 &&
      discountValue >= previewBasePrice
    ) {
      setError('Số tiền giảm phải nhỏ hơn giá gốc sản phẩm.');
      return;
    }
    if (form.startsAt && form.endsAt && Date.parse(form.endsAt) <= Date.parse(form.startsAt)) {
      setError('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }

    const payload: DiscountInput = {
      productId,
      name: form.name.trim() || null,
      discountType: form.discountType,
      discountValue,
      promoTag: form.promoTag.trim() || null,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      isActive: form.isActive,
      note: form.note.trim() || null,
    };

    setSaving(true);
    try {
      if (form.id !== null) {
        const updated = await updateDiscount(form.id, payload);
        onNotice(`Đã cập nhật giảm giá cho ${updated.productCode} (${formatVnd(updated.salePrice)}).`);
      } else {
        const created = await createDiscount(payload);
        onNotice(`Đã tạo giảm giá mới cho ${created.productCode} (${formatVnd(created.salePrice)}).`);
      }
      setForm(EMPTY_FORM);
      await loadDiscounts();
      await onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: DiscountRecord) => {
    setSaving(true);
    setError('');
    try {
      const updated = await setDiscountStatus(item.id, !item.isActive);
      onNotice(
        updated.isActive
          ? `Đã bật giảm giá ${updated.productCode} (${formatVnd(updated.salePrice)}).`
          : `Đã tắt giảm giá ${updated.productCode}, hoàn về giá gốc ${formatVnd(updated.originalPrice)}.`
      );
      await loadDiscounts();
      await onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: DiscountRecord) => {
    if (!window.confirm(`Xóa chương trình giảm giá của ${item.productCode}?`)) return;
    setSaving(true);
    setError('');
    try {
      await deleteDiscount(item.id);
      if (form.id === item.id) setForm(EMPTY_FORM);
      onNotice(`Đã xóa giảm giá của ${item.productCode}.`);
      await loadDiscounts();
      await onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel__head">
        <h2 className="admin-panel__title">
          Quản lý giảm giá (bảng <code>discounts</code> — {activeCount}/{discounts.length} đang bật)
        </h2>
        <div className="admin-row-actions">
          <button
            type="button"
            className={`admin-mini-btn ${filter === 'all' ? 'admin-mini-btn--dark' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tất cả ({discounts.length})
          </button>
          <button
            type="button"
            className={`admin-mini-btn ${filter === 'active' ? 'admin-mini-btn--dark' : ''}`}
            onClick={() => setFilter('active')}
          >
            Đang bật ({activeCount})
          </button>
          <button
            type="button"
            className={`admin-mini-btn ${filter === 'inactive' ? 'admin-mini-btn--dark' : ''}`}
            onClick={() => setFilter('inactive')}
          >
            Đang tắt ({discounts.length - activeCount})
          </button>
        </div>
      </div>

      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      <form className="admin-discount-form" onSubmit={(e) => void handleSubmit(e)}>
        <div className="admin-discount-grid">
          <label className="admin-discount-field">
            <span>Sản phẩm *</span>
            <select
              className="admin-input"
              required
              value={form.productId}
              onChange={(e) => setForm((prev) => ({ ...prev, productId: e.target.value }))}
            >
              <option value="">-- Chọn sản phẩm --</option>
              {products.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-discount-field">
            <span>Tên chương trình</span>
            <input
              type="text"
              className="admin-input"
              placeholder="Vd: Flash Sale cuối tuần"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </label>

          <label className="admin-discount-field">
            <span>Loại giảm giá</span>
            <select
              className="admin-input"
              value={form.discountType}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  discountType: e.target.value as DiscountType,
                }))
              }
            >
              <option value="percent">Theo phần trăm (%)</option>
              <option value="fixed">Theo số tiền (VND)</option>
            </select>
          </label>

          <label className="admin-discount-field">
            <span>
              Giá trị giảm *{' '}
              {form.discountType === 'percent' ? '(1–99%)' : '(VND)'}
            </span>
            <input
              type="number"
              min={1}
              max={form.discountType === 'percent' ? 99 : undefined}
              required
              className="admin-input"
              value={form.discountValue}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, discountValue: e.target.value }))
              }
            />
          </label>

          <label className="admin-discount-field">
            <span>Tag ưu đãi</span>
            <input
              type="text"
              className="admin-input"
              placeholder="Vd: Giảm sốc"
              value={form.promoTag}
              onChange={(e) => setForm((prev) => ({ ...prev, promoTag: e.target.value }))}
            />
          </label>

          <label className="admin-discount-field">
            <span>Bắt đầu</span>
            <input
              type="datetime-local"
              className="admin-input"
              value={form.startsAt}
              onChange={(e) => setForm((prev) => ({ ...prev, startsAt: e.target.value }))}
            />
          </label>

          <label className="admin-discount-field">
            <span>Kết thúc</span>
            <input
              type="datetime-local"
              className="admin-input"
              value={form.endsAt}
              onChange={(e) => setForm((prev) => ({ ...prev, endsAt: e.target.value }))}
            />
          </label>

          <label className="admin-discount-field">
            <span>Ghi chú nội bộ</span>
            <input
              type="text"
              className="admin-input"
              placeholder="Tùy chọn"
              value={form.note}
              onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
            />
          </label>
        </div>

        <div className="admin-discount-toolbar">
          <label className="admin-discount-check">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isActive: e.target.checked }))
              }
            />
            <span>Kích hoạt ngay (tự đồng bộ giá lên bảng <code>products</code>)</span>
          </label>

          {selectedProduct && (
            <div className="admin-discount-preview">
              Giá gốc: <strong>{formatVnd(previewBasePrice)}</strong> → Sau giảm:{' '}
              <strong>{formatVnd(previewSalePrice)}</strong>
            </div>
          )}

          <div className="admin-row-actions">
            {form.id !== null && (
              <button
                type="button"
                className="admin-mini-btn"
                onClick={() => setForm(EMPTY_FORM)}
              >
                Hủy sửa
              </button>
            )}
            <button
              type="submit"
              className="admin-mini-btn admin-mini-btn--dark"
              disabled={saving}
            >
              {saving
                ? 'Đang lưu...'
                : form.id !== null
                ? 'Cập nhật giảm giá'
                : 'Thêm giảm giá'}
            </button>
          </div>
        </div>
      </form>

      <div className="admin-discount-toolbar">
        <input
          type="search"
          className="admin-input"
          placeholder="Tìm theo mã SP, tên SP, chương trình, tag..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Tìm chương trình giảm giá"
        />
        <button
          type="button"
          className="admin-mini-btn"
          disabled={loading}
          onClick={() => void loadDiscounts()}
        >
          ↻ Tải lại
        </button>
      </div>

      {loading ? (
        <p role="status">Đang tải danh sách giảm giá...</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Chương trình</th>
                <th>Mức giảm</th>
                <th>Giá gốc → Giá giảm</th>
                <th>Tag</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {visibleDiscounts.length === 0 ? (
                <tr>
                  <td colSpan={8}>Chưa có chương trình giảm giá phù hợp.</td>
                </tr>
              ) : (
                visibleDiscounts.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.productCode}</strong>
                      <div>{item.productName}</div>
                    </td>
                    <td>
                      {item.name || '—'}
                      {item.note && <div className="admin-discount-note">{item.note}</div>}
                    </td>
                    <td>
                      {item.discountType === 'percent'
                        ? `-${item.discountValue}%`
                        : `-${formatVnd(item.discountValue)} (-${item.discountPercent}%)`}
                    </td>
                    <td>
                      <div>{formatVnd(item.originalPrice)}</div>
                      <strong>{formatVnd(item.salePrice)}</strong>
                    </td>
                    <td>{item.promoTag || '—'}</td>
                    <td>
                      <div>{item.startsAt ? new Date(item.startsAt).toLocaleString('vi-VN') : 'Ngay'}</div>
                      <div>{item.endsAt ? new Date(item.endsAt).toLocaleString('vi-VN') : 'Không giới hạn'}</div>
                    </td>
                    <td>
                      <span
                        className={`admin-pill ${
                          item.isActive ? 'admin-pill--ok' : 'admin-pill--warn'
                        }`}
                      >
                        {item.isActive ? 'Đang bật' : 'Đang tắt'}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-mini-btn"
                          disabled={saving}
                          onClick={() => handleEdit(item)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="admin-mini-btn admin-mini-btn--dark"
                          disabled={saving}
                          onClick={() => void handleToggle(item)}
                        >
                          {item.isActive ? 'Tắt' : 'Bật'}
                        </button>
                        <button
                          type="button"
                          className="admin-mini-btn admin-mini-btn--danger"
                          disabled={saving}
                          onClick={() => void handleDelete(item)}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
