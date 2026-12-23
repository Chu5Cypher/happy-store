import { useEffect, useState, type FormEvent } from 'react';
import type { ProductItem } from './ProductCard';
import { getErrorMessage } from '../services/api';
import { resolvePublicAssetUrl } from '../utils/publicAssetUrl';
import { ImageUploadControl } from './ImageUploadControl';
import {
  createBanner,
  deleteBanner,
  getAdminBanners,
  updateBanner,
  type BannerInput,
  type ManagedBanner,
} from '../services/bannerService';
import './AdminBannerManager.css';

interface AdminBannerManagerProps {
  products: ProductItem[];
}

interface BannerFormState {
  id: number | null;
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  targetProductId: string;
  secondaryCtaLabel: string;
  highlightNote: string;
  sortOrder: string;
  isActive: boolean;
}

const EMPTY_FORM: BannerFormState = {
  id: null,
  slug: '',
  badge: '',
  title: '',
  subtitle: '',
  imageUrl: '',
  ctaLabel: 'Xem sản phẩm',
  targetProductId: '',
  secondaryCtaLabel: 'Khám phá thêm',
  highlightNote: '',
  sortOrder: '1',
  isActive: true,
};

const BANNER_IMAGE_SUGGESTIONS = [
  '/images/banners/hot-wheels-bmw-m4-gt3.png',
  '/images/banners/play-doh-ice-cream.png',
  '/images/banners/pokemon-chaos-rising.png',
  '/images/banners/rastar-ferrari.png',
];

function toBannerInput(form: BannerFormState): BannerInput {
  return {
    slug: form.slug.trim().toLowerCase(),
    badge: form.badge.trim(),
    title: form.title.trim(),
    subtitle: form.subtitle.trim(),
    imageUrl: form.imageUrl.trim(),
    ctaLabel: form.ctaLabel.trim(),
    targetProductId: form.targetProductId
      ? Number(form.targetProductId)
      : null,
    secondaryCtaLabel: form.secondaryCtaLabel.trim() || null,
    highlightNote: form.highlightNote.trim() || null,
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
  };
}

function toFormState(banner: ManagedBanner): BannerFormState {
  return {
    id: banner.id,
    slug: banner.slug,
    badge: banner.badge,
    title: banner.title,
    subtitle: banner.subtitle,
    imageUrl: banner.imageUrl,
    ctaLabel: banner.ctaLabel,
    targetProductId:
      banner.targetProductId == null ? '' : String(banner.targetProductId),
    secondaryCtaLabel: banner.secondaryCtaLabel ?? '',
    highlightNote: banner.highlightNote ?? '',
    sortOrder: String(banner.sortOrder),
    isActive: banner.isActive,
  };
}

function sortBanners(banners: ManagedBanner[]) {
  return [...banners].sort(
    (first, second) =>
      first.sortOrder - second.sortOrder || first.id - second.id
  );
}

export function AdminBannerManager({ products }: AdminBannerManagerProps) {
  const [banners, setBanners] = useState<ManagedBanner[]>([]);
  const [form, setForm] = useState<BannerFormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getAdminBanners(controller.signal)
      .then((rows) => {
        if (active) {
          setBanners(sortBanners(rows));
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const resetForm = () => setForm(EMPTY_FORM);

  const refreshBanners = () => {
    setError('');
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const sortOrder = Number(form.sortOrder);
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 65535) {
      setError('Thứ tự hiển thị phải là số nguyên từ 0 đến 65535.');
      return;
    }

    const input = toBannerInput(form);
    if (
      input.targetProductId !== null &&
      (!Number.isSafeInteger(input.targetProductId) ||
        input.targetProductId <= 0)
    ) {
      setError('Vui lòng chọn sản phẩm hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      const saved =
        form.id === null
          ? await createBanner(input)
          : await updateBanner(form.id, input);
      setBanners((current) =>
        sortBanners([
          ...current.filter((banner) => banner.id !== saved.id),
          saved,
        ])
      );
      setNotice(
        form.id === null
          ? `Đã thêm banner “${saved.title}”.`
          : `Đã cập nhật banner “${saved.title}”.`
      );
      resetForm();
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner: ManagedBanner) => {
    setError('');
    setNotice('');
    try {
      const updated = await updateBanner(
        banner.id,
        toBannerInput(toFormState({ ...banner, isActive: !banner.isActive }))
      );
      setBanners((current) =>
        sortBanners(
          current.map((item) => (item.id === updated.id ? updated : item))
        )
      );
      setNotice(
        updated.isActive
          ? `Đã hiển thị banner “${updated.title}”.`
          : `Đã ẩn banner “${updated.title}”.`
      );
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  };

  const handleDelete = async (banner: ManagedBanner) => {
    if (!window.confirm(`Xóa banner “${banner.title}”?`)) return;
    setError('');
    setNotice('');
    try {
      await deleteBanner(banner.id);
      setBanners((current) => current.filter((item) => item.id !== banner.id));
      if (form.id === banner.id) resetForm();
      setNotice(`Đã xóa banner “${banner.title}”.`);
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  };

  return (
    <section className="admin-panel">
      <div className="admin-panel__head">
        <div>
          <h2 className="admin-panel__title">Quản lý banner trang chủ</h2>
          <p className="admin-banner-manager__hint">
            Thêm, chỉnh sửa, sắp xếp, liên kết sản phẩm và bật/tắt banner.
          </p>
        </div>
        <button
          type="button"
          className="admin-mini-btn"
          onClick={refreshBanners}
          disabled={loading}
        >
          ↻ Tải lại
        </button>
      </div>

      {error && <p className="admin-banner-manager__error" role="alert">{error}</p>}
      {notice && <p className="admin-banner-manager__notice" role="status">{notice}</p>}

      <form className="admin-form-grid" onSubmit={(event) => void handleSave(event)}>
        <h3 className="admin-banner-manager__form-title admin-form-full">
          {form.id === null ? 'Thêm banner mới' : `Sửa banner: ${form.title}`}
        </h3>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-slug">
            Slug *
          </label>
          <input
            id="admin-banner-slug"
            className="auth-field__input"
            value={form.slug}
            onChange={(event) =>
              setForm((current) => ({ ...current, slug: event.target.value }))
            }
            placeholder="vi-du-banner-moi"
            required
            maxLength={100}
          />
        </div>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-badge">
            Nhãn banner *
          </label>
          <input
            id="admin-banner-badge"
            className="auth-field__input"
            value={form.badge}
            onChange={(event) =>
              setForm((current) => ({ ...current, badge: event.target.value }))
            }
            required
            maxLength={100}
          />
        </div>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-title">
            Tiêu đề *
          </label>
          <input
            id="admin-banner-title"
            className="auth-field__input"
            value={form.title}
            onChange={(event) =>
              setForm((current) => ({ ...current, title: event.target.value }))
            }
            required
            maxLength={255}
          />
        </div>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-image">
            Đường dẫn ảnh *
          </label>
          <input
            id="admin-banner-image"
            className="auth-field__input"
            list="admin-banner-image-options"
            value={form.imageUrl}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                imageUrl: event.target.value,
              }))
            }
            placeholder="/images/banners/ten-anh.png"
            required
            maxLength={500}
          />
          <datalist id="admin-banner-image-options">
            {BANNER_IMAGE_SUGGESTIONS.map((imagePath) => (
              <option key={imagePath} value={imagePath} />
            ))}
          </datalist>
          <ImageUploadControl
            disabled={saving}
            onUploaded={(imageUrl) =>
              setForm((current) => ({ ...current, imageUrl }))
            }
          />
        </div>

        <div className="auth-field admin-form-full">
          <label className="auth-field__label" htmlFor="admin-banner-subtitle">
            Mô tả *
          </label>
          <textarea
            id="admin-banner-subtitle"
            className="admin-textarea"
            value={form.subtitle}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                subtitle: event.target.value,
              }))
            }
            required
            rows={3}
            maxLength={5000}
          />
        </div>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-product">
            Sản phẩm liên kết
          </label>
          <select
            id="admin-banner-product"
            className="auth-field__input"
            value={form.targetProductId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                targetProductId: event.target.value,
              }))
            }
          >
            <option value="">Không liên kết</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.code} — {product.name}
              </option>
            ))}
          </select>
        </div>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-order">
            Thứ tự hiển thị
          </label>
          <input
            id="admin-banner-order"
            type="number"
            min={0}
            max={65535}
            step={1}
            className="auth-field__input"
            value={form.sortOrder}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                sortOrder: event.target.value,
              }))
            }
            required
          />
        </div>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-cta">
            Nút chính
          </label>
          <input
            id="admin-banner-cta"
            className="auth-field__input"
            value={form.ctaLabel}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                ctaLabel: event.target.value,
              }))
            }
            required
            maxLength={100}
          />
        </div>

        <div className="auth-field">
          <label
            className="auth-field__label"
            htmlFor="admin-banner-secondary-cta"
          >
            Nút phụ
          </label>
          <input
            id="admin-banner-secondary-cta"
            className="auth-field__input"
            value={form.secondaryCtaLabel}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                secondaryCtaLabel: event.target.value,
              }))
            }
            maxLength={100}
          />
        </div>

        <div className="auth-field">
          <label className="auth-field__label" htmlFor="admin-banner-highlight">
            Dòng nổi bật
          </label>
          <input
            id="admin-banner-highlight"
            className="auth-field__input"
            value={form.highlightNote}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                highlightNote: event.target.value,
              }))
            }
            maxLength={255}
          />
        </div>

        <label className="admin-banner-manager__active">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                isActive: event.target.checked,
              }))
            }
          />
          Hiển thị trên trang chủ
        </label>

        <div className="admin-row-actions admin-form-full">
          <button
            type="submit"
            className="admin-mini-btn admin-mini-btn--dark"
            disabled={saving}
          >
            {saving
              ? 'Đang lưu...'
              : form.id === null
              ? 'Thêm banner'
              : 'Lưu thay đổi'}
          </button>
          {form.id !== null && (
            <button
              type="button"
              className="admin-mini-btn"
              onClick={resetForm}
              disabled={saving}
            >
              Hủy sửa
            </button>
          )}
        </div>
      </form>

      <div className="admin-banner-manager__list">
        <h3 className="admin-banner-manager__form-title">
          Banner đã tạo ({banners.length})
        </h3>
        {loading ? (
          <p role="status">Đang tải banner...</p>
        ) : banners.length === 0 ? (
          <p role="status">Chưa có banner nào.</p>
        ) : (
          banners.map((banner) => (
            <article className="admin-banner-item" key={banner.id}>
              <img
                className="admin-banner-item__image"
                src={resolvePublicAssetUrl(banner.imageUrl)}
                alt=""
              />
              <div className="admin-banner-item__content">
                <div className="admin-banner-item__title-row">
                  <h4>{banner.title}</h4>
                  <span
                    className={`admin-pill ${
                      banner.isActive
                        ? 'admin-pill--ok'
                        : 'admin-pill--warn'
                    }`}
                  >
                    {banner.isActive ? 'Đang hiển thị' : 'Đã ẩn'}
                  </span>
                </div>
                <p>{banner.badge} · Thứ tự {banner.sortOrder}</p>
                <p>
                  Sản phẩm:{' '}
                  {banner.targetProductName
                    ? `${banner.targetProductCode} — ${banner.targetProductName}`
                    : 'Chưa liên kết'}
                </p>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-mini-btn"
                    onClick={() => {
                      setForm(toFormState(banner));
                      setNotice('');
                      setError('');
                    }}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn"
                    aria-pressed={banner.isActive}
                    onClick={() => void handleToggleActive(banner)}
                  >
                    {banner.isActive ? 'Ẩn banner' : 'Hiện banner'}
                  </button>
                  <button
                    type="button"
                    className="admin-mini-btn admin-mini-btn--danger"
                    onClick={() => void handleDelete(banner)}
                  >
                    Xóa
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
