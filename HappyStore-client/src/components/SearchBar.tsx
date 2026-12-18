// #region Imports & Types
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { ProductItem } from './ProductCard';

export interface SearchFilterState {
  keyword: string;
  categoryCode: string; // '' = tất cả, hoặc 'MH', 'LG', 'TT', 'BB'
  priceRange: 'all' | 'under-150k' | '150k-300k' | 'over-300k';
  onlyInStock: boolean;
}

export interface CategoryOption {
  id: number;
  code: string;
  name: string;
}

interface SearchBarProps {
  filters: SearchFilterState;
  categories?: CategoryOption[];
  trendingProducts?: ProductItem[];
  onChangeFilters: (next: SearchFilterState) => void;
  onResetFilters: () => void;
  onSelectTrending?: (keyword: string) => void;
  onSubmit?: () => void;
}

const DEFAULT_CATEGORIES: CategoryOption[] = [
  { id: 1, code: 'MH', name: 'Mô hình & Xe' },
  { id: 2, code: 'LG', name: 'Lắp ghép & Xếp hình' },
  { id: 3, code: 'TT', name: 'Đồ chơi trí tuệ' },
  { id: 4, code: 'BB', name: 'Đồ chơi cho bé' },
];

const TRENDING_KEYWORDS = [
  'MHSP001',
  'Lắp ghép',
  'Robot',
  'Rubiks',
  'Silicon',
];
// #endregion

// #region SearchBar Component
export function SearchBar({
  filters,
  categories = DEFAULT_CATEGORIES,
  trendingProducts = [],
  onChangeFilters,
  onResetFilters,
  onSelectTrending,
  onSubmit,
}: SearchBarProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmedQuery = filters.keyword.trim().toLowerCase();

  const matchedProducts = useMemo(() => {
    if (!trimmedQuery) return [];
    return trendingProducts
      .filter((p) => {
        const matchName = p.name.toLowerCase().includes(trimmedQuery);
        const matchCode = p.code.toLowerCase().includes(trimmedQuery);
        const matchBrand = (p.brand ?? '').toLowerCase().includes(trimmedQuery);
        return matchName || matchCode || matchBrand;
      })
      .slice(0, 6);
  }, [trendingProducts, trimmedQuery]);

  const topTrendingItems = useMemo(() => {
    const hotList = trendingProducts.filter((p) => p.isHot || p.isNew);
    return (hotList.length > 0 ? hotList : trendingProducts).slice(0, 4);
  }, [trendingProducts]);

  const hasActiveFilter =
    trimmedQuery !== '' ||
    filters.categoryCode !== '' ||
    filters.priceRange !== 'all' ||
    filters.onlyInStock;

  const triggerSearch = () => {
    setIsDropdownOpen(false);
    if (!hasActiveFilter) {
      inputRef.current?.focus();
      setIsDropdownOpen(true);
      return;
    }
    onChangeFilters({ ...filters });
    onSubmit?.();
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerSearch();
  };

  const handleIconClick = () => {
    triggerSearch();
  };

  const handlePickItem = (value: string) => {
    const nextFilters = { ...filters, keyword: value };
    onChangeFilters(nextFilters);
    setIsDropdownOpen(false);
    onSelectTrending?.(value);
    onSubmit?.();
  };

  const listToRender = trimmedQuery ? matchedProducts : topTrendingItems;

  return (
    <section
      className="search-bar search-bar--visible"
      aria-label="Tìm kiếm và lọc đồ chơi"
    >
      <div className="search-bar__inner">
        <form onSubmit={handleFormSubmit} className="search-bar__row">
          <div className="search-bar__input-wrap" ref={wrapRef}>
            <input
              ref={inputRef}
              type="text"
              value={filters.keyword}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                onChangeFilters({ ...filters, keyword: e.target.value });
                setIsDropdownOpen(true);
              }}
              placeholder="Tìm tên đồ chơi hoặc mã MHSP001..."
              aria-label="Tìm tên đồ chơi hoặc mã sản phẩm"
              className="search-bar__input search-bar__input--with-icon"
            />

            <button
              type="button"
              onClick={handleIconClick}
              aria-label="Thực hiện tìm kiếm"
              title="Tìm kiếm"
              className="search-bar__icon-btn"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            {isDropdownOpen && (
              <div
                className="search-trending"
                role="listbox"
                aria-label={
                  trimmedQuery
                    ? 'Sản phẩm đang tìm'
                    : 'Xu hướng tìm kiếm nhiều nhất'
                }
              >
                <div className="search-trending__header">
                  <span>
                    {trimmedQuery
                      ? `Đang tìm "${filters.keyword.trim()}"`
                      : 'Xu hướng tìm kiếm nhiều nhất'}
                  </span>
                  <span className="search-trending__badge">
                    {trimmedQuery ? `${matchedProducts.length} kết quả` : 'HOT'}
                  </span>
                </div>

                {trimmedQuery && matchedProducts.length === 0 ? (
                  <div className="search-trending__empty">
                    Không tìm thấy sản phẩm khớp "{filters.keyword.trim()}".
                  </div>
                ) : (
                  <div className="search-trending__list">
                    {listToRender.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="search-trending__item"
                        onClick={() => handlePickItem(item.code)}
                      >
                        <span className="search-trending__item-name">
                          {item.name}
                        </span>
                        <span className="search-trending__item-meta">
                          {item.code} • {item.price.toLocaleString('vi-VN')}đ
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="search-trending__tags">
                  {TRENDING_KEYWORDS.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      className="search-trending__tag"
                      onClick={() => handlePickItem(kw)}
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <select
            value={filters.categoryCode}
            onChange={(e) =>
              onChangeFilters({ ...filters, categoryCode: e.target.value })
            }
            aria-label="Lọc theo loại đồ chơi"
            className="search-bar__select"
          >
            <option value="">Tất cả loại đồ chơi</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.code}>
                {cat.code} - {cat.name}
              </option>
            ))}
          </select>

          <select
            value={filters.priceRange}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                priceRange: e.target.value as SearchFilterState['priceRange'],
              })
            }
            aria-label="Lọc theo khoảng giá"
            className="search-bar__select"
          >
            <option value="all">Mọi mức giá</option>
            <option value="under-150k">Dưới 150.000đ</option>
            <option value="150k-300k">150.000đ – 300.000đ</option>
            <option value="over-300k">Trên 300.000đ</option>
          </select>

          <label className="search-bar__checkbox-label">
            <input
              type="checkbox"
              checked={filters.onlyInStock}
              onChange={(e) =>
                onChangeFilters({ ...filters, onlyInStock: e.target.checked })
              }
              className="search-bar__checkbox"
            />
            <span>Còn hàng</span>
          </label>

          <button
            type="button"
            onClick={onResetFilters}
            style={{
              visibility: hasActiveFilter ? 'visible' : 'hidden',
              pointerEvents: hasActiveFilter ? 'auto' : 'none',
            }}
            className="search-bar__reset-btn"
          >
            Đặt lại
          </button>
        </form>
      </div>
    </section>
  );
}
// #endregion