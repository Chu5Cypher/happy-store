import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BannerSlide } from '../services/bannerService';
import { resolvePublicAssetUrl } from '../utils/publicAssetUrl';

function BannerImage({ slide }: { slide: BannerSlide }) {
  const primaryImage = resolvePublicAssetUrl(slide.imageUrl);
  const fallbackImage = slide.targetProductImageUrl
    ? resolvePublicAssetUrl(slide.targetProductImageUrl)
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
      alt=""
      className="hero-banner__image"
      onError={handleImageError}
    />
  );
}

interface BannerProps {
  slides: BannerSlide[];
}

export function Banner({ slides }: BannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const id = setInterval(() => {
      setActiveIndex((previous) =>
        previous === slides.length - 1 ? 0 : previous + 1
      );
    }, 5000);
    return () => clearInterval(id);
  }, [slides.length]);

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
        {currentSlide.targetProductId !== null ? (
          <Link
            to={`/products/${currentSlide.targetProductId}`}
            aria-label={`Xem sản phẩm ${currentSlide.targetProductName ?? currentSlide.title}`}
            className="hero-banner__image-link"
          >
            <BannerImage key={currentSlide.id} slide={currentSlide} />
          </Link>
        ) : (
          <div className="hero-banner__image-link hero-banner__image-link--static">
            <BannerImage key={currentSlide.id} slide={currentSlide} />
          </div>
        )}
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
            <Link
              to={
                currentSlide.targetProductId !== null
                  ? `/products/${currentSlide.targetProductId}`
                  : '/products'
              }
              className="hero-banner__cta"
            >
              Xem sản phẩm <span aria-hidden="true">→</span>
            </Link>
            {currentSlide.targetProductName && (
              <span className="hero-banner__product-hint">
                Đang nổi bật: {currentSlide.targetProductName}
              </span>
            )}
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
