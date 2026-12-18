import { useEffect, useState } from 'react';

export interface BannerSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  secondaryCtaLabel?: string;
  highlightCode?: string;
  highlightNote?: string;
}

interface BannerProps {
  slides?: BannerSlide[];
  initialIndex?: number;
  onPrimaryAction?: (slide: BannerSlide) => void;
  onSecondaryAction?: (slide: BannerSlide) => void;
}

export const DEFAULT_BANNERS: BannerSlide[] = [
  {
    id: 'bold-play-hero',
    badge: 'BỘ SƯU TẬP MỚI • BOLD PLAY',
    title: 'Khám Phá Đồ Chơi Sáng Tạo & Sưu Tầm Cực Chất',
    subtitle:
      'Từ mô hình lắp ghép, xe sưu tầm mã chuẩn đến đồ chơi trí tuệ an toàn — chọn nhanh cho bé và góc trưng bày của bạn.',
    ctaLabel: 'Xem ngay sản phẩm',
    secondaryCtaLabel: 'Hàng mới về',
    highlightCode: 'MHSP001',
    highlightNote: 'Bản giới hạn đang có sẵn',
  },
  {
    id: 'assembly-collection',
    badge: 'LẮP GHÉP & TƯ DUY',
    title: 'Xây Dựng Thế Giới Riêng Với Bộ Lắp Ghép Cao Cấp',
    subtitle:
      'Rèn luyện khả năng tập trung, sáng tạo không gian và phối hợp tay - mắt với các bộ ghép mảnh chi tiết sắc nét.',
    ctaLabel: 'Khám phá lắp ghép',
    secondaryCtaLabel: 'Xem khuyến mãi',
    highlightCode: 'LGSP004',
    highlightNote: 'Ưu đãi combo cuối tuần',
  },
  {
    id: 'smart-play-kids',
    badge: 'AN TOÀN CHO BÉ',
    title: 'Đồ Chơi Trí Tuệ & Vận Động Nhẹ Nhàng Mỗi Ngày',
    subtitle:
      'Chất liệu thân thiện, góc bo an toàn, màu sắc sinh động giúp bé vui học và phát triển kỹ năng tự nhiên.',
    ctaLabel: 'Chọn cho bé ngay',
    secondaryCtaLabel: 'Tất cả danh mục',
    highlightCode: 'BBSP002',
    highlightNote: 'Được phụ huynh tin chọn',
  },
];

export function Banner({
  slides = DEFAULT_BANNERS,
  initialIndex = 0,
  onPrimaryAction,
  onSecondaryAction,
}: BannerProps) {
  const safeSlides = slides.length > 0 ? slides : DEFAULT_BANNERS;
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    setActiveIndex((prev) => (prev < safeSlides.length ? prev : 0));
  }, [safeSlides.length]);

  const currentSlide = safeSlides[activeIndex] ?? safeSlides[0];
  const hasMultipleSlides = safeSlides.length > 1;

  const handlePrev = () => {
    setActiveIndex((prev) =>
      prev === 0 ? safeSlides.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) =>
      prev === safeSlides.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <section className="hero-banner" aria-label="Banner nổi bật">
      <div className="hero-banner__body">
        <div className="hero-banner__content">
          <div className="hero-banner__top-bar">
            <span className="hero-banner__badge">{currentSlide.badge}</span>
            {hasMultipleSlides && (
              <span className="hero-banner__counter">
                {activeIndex + 1} / {safeSlides.length}
              </span>
            )}
          </div>

          <h1 className="hero-banner__title">{currentSlide.title}</h1>
          <p className="hero-banner__subtitle">{currentSlide.subtitle}</p>

          <div className="hero-banner__actions">
            <button
              type="button"
              onClick={() => onPrimaryAction?.(currentSlide)}
              className="hero-banner__btn hero-banner__btn--primary"
            >
              {currentSlide.ctaLabel}
            </button>

            {currentSlide.secondaryCtaLabel && (
              <button
                type="button"
                onClick={() => onSecondaryAction?.(currentSlide)}
                className="hero-banner__btn hero-banner__btn--secondary"
              >
                {currentSlide.secondaryCtaLabel}
              </button>
            )}
          </div>
        </div>

        {(currentSlide.highlightCode || currentSlide.highlightNote) && (
          <aside className="hero-banner__card" aria-label="Sản phẩm tiêu điểm">
            <span className="hero-banner__card-label">MÃ NỔI BẬT</span>
            {currentSlide.highlightCode && (
              <div className="hero-banner__card-code">
                {currentSlide.highlightCode}
              </div>
            )}
            {currentSlide.highlightNote && (
              <div className="hero-banner__card-note">
                {currentSlide.highlightNote}
              </div>
            )}
          </aside>
        )}
      </div>

      {hasMultipleSlides && (
        <div className="hero-banner__controls" aria-label="Chuyển banner">
          <div className="hero-banner__dots">
            {safeSlides.map((item, index) => {
              const isSelected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Chuyển đến banner ${index + 1}`}
                  aria-current={isSelected ? 'true' : 'false'}
                  className={`hero-banner__dot ${
                    isSelected ? 'hero-banner__dot--active' : ''
                  }`}
                />
              );
            })}
          </div>

          <div className="hero-banner__nav-btns">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Banner trước"
              className="hero-banner__arrow-btn"
            >
              Trước
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Banner kế tiếp"
              className="hero-banner__arrow-btn"
            >
              Sau
            </button>
          </div>
        </div>
      )}
    </section>
  );
}