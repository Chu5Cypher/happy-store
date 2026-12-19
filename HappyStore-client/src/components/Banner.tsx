import { useState, type MouseEvent } from 'react';
import type { BannerSlide } from '../services/bannerService';

interface BannerProps {
  slides: BannerSlide[];
  onPrimaryAction?: (slide: BannerSlide) => void;
  onSecondaryAction?: (slide: BannerSlide) => void;
  canAddToCart?: (slide: BannerSlide) => boolean;
  onAddToCart?: (
    slide: BannerSlide,
    event: MouseEvent<HTMLButtonElement>
  ) => void;
}

function resolvePublicImageUrl(imageUrl: string) {
  if (/^https:\/\//i.test(imageUrl)) return imageUrl;
  const baseUrl = import.meta.env.BASE_URL.replace(/\/+$/, '');
  return `${baseUrl}/${imageUrl.replace(/^\/+/, '')}`;
}

function BannerImage({ slide }: { slide: BannerSlide }) {
  const primaryImage = resolvePublicImageUrl(slide.imageUrl);
  const fallbackImage = slide.targetProductImageUrl
    ? resolvePublicImageUrl(slide.targetProductImageUrl)
    : null;
  const [imageUrl, setImageUrl] = useState(primaryImage);
  const [unavailable, setUnavailable] = useState(false);

  const handleImageError = () => {
    if (fallbackImage && imageUrl !== fallbackImage) {
      setImageUrl(fallbackImage);
      return;
    }
    setUnavailable(true);
  };

  if (unavailable) {
    return (
      <div
        className="hero-banner__image-fallback"
        role="img"
        aria-label={`Không tải được ảnh banner ${slide.title}`}
      >
        Không tải được ảnh banner
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={slide.title}
      className="hero-banner__image"
      onError={handleImageError}
    />
  );
}

export function Banner({
  slides,
  onPrimaryAction,
  onSecondaryAction,
  canAddToCart,
  onAddToCart,
}: BannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (slides.length === 0) return null;

  const selectedIndex = Math.min(activeIndex, slides.length - 1);
  const currentSlide = slides[selectedIndex];
  const hasMultipleSlides = slides.length > 1;

  const handlePrev = () => {
    setActiveIndex((previous) =>
      previous === 0 ? slides.length - 1 : previous - 1
    );
  };

  const handleNext = () => {
    setActiveIndex((previous) =>
      previous === slides.length - 1 ? 0 : previous + 1
    );
  };

  return (
    <section className="hero-banner" aria-label="Banner nổi bật">
      <div className="hero-banner__stage">
        <BannerImage key={currentSlide.id} slide={currentSlide} />
        <div className="hero-banner__content">
          <div className="hero-banner__top-bar">
            <span className="hero-banner__badge">{currentSlide.badge}</span>
            {hasMultipleSlides && (
              <span className="hero-banner__counter">
                {selectedIndex + 1} / {slides.length}
              </span>
            )}
          </div>

          <h1 className="hero-banner__title">{currentSlide.title}</h1>
          <p className="hero-banner__subtitle">{currentSlide.subtitle}</p>

          <div className="hero-banner__actions">
            <button
              type="button"
              onClick={() => onPrimaryAction?.(currentSlide)}
              disabled={currentSlide.targetProductId === null}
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

            <button
              type="button"
              onClick={(event) => onAddToCart?.(currentSlide, event)}
              disabled={!canAddToCart?.(currentSlide)}
              className="hero-banner__btn hero-banner__btn--secondary"
            >
              Thêm vào giỏ hàng
            </button>
          </div>
        </div>
      </div>

      {hasMultipleSlides && (
        <div className="hero-banner__controls" aria-label="Chuyển banner">
          <div className="hero-banner__dots">
            {slides.map((slide, index) => {
              const isSelected = index === selectedIndex;
              return (
                <button
                  key={slide.id}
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
