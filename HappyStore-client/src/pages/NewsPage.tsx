// #region Imports & Types
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../services/api';
import { getPublishedNews, type NewsArticle } from '../services/newsService';
import './NewsPage.css';

// #endregion

// #region NewsPage Component
export function NewsPage() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [keyword, setKeyword] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null
  );

  useEffect(() => {
    const controller = new AbortController();
    getPublishedNews(controller.signal)
      .then(setArticles)
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    articles.forEach((a) => {
      if (a.category?.trim()) set.add(a.category.trim());
    });
    return ['all', ...Array.from(set)];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return articles.filter((a) => {
      const matchCat =
        selectedCategory === 'all' || a.category === selectedCategory;
      const matchKeyword =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q);
      return matchCat && matchKeyword;
    });
  }, [articles, selectedCategory, keyword]);

  const activeArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) ?? null,
    [articles, selectedArticleId]
  );

  return (
    <div className="news-page">
      <section className="news-hero">
        <div>
          <span className="news-hero__badge">BẢN TIN &amp; CẨM NANG HAPPYSTORE</span>
          <h1 className="news-hero__title">Tin Tức &amp; Khám Phá Cho Bé</h1>
          <p className="news-hero__desc">
            Cập nhật sản phẩm mới về, chương trình ưu đãi và mẹo chọn đồ chơi
            phát triển trí tuệ cùng HappyStore.
          </p>
        </div>

        <Link to="/products" className="cart-back-btn">
          Khám phá đồ chơi →
        </Link>
      </section>

        {loading ? (
          <div className="news-article" role="status">Đang tải tin tức...</div>
        ) : error ? (
          <div className="news-article" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="cart-back-btn"
              onClick={() => {
                setLoading(true);
                setError('');
                setReloadKey((key) => key + 1);
              }}
            >
              Thử tải lại
            </button>
          </div>
        ) : activeArticle ? (
        <article className="news-article">
          <div>
            <button
              type="button"
              className="cart-back-btn"
              onClick={() => setSelectedArticleId(null)}
            >
              ← Quay lại danh sách tin tức
            </button>
          </div>

          <div className="news-card__meta">
            <span className="news-card__cat">{activeArticle.category}</span>
            <span>Đăng ngày: {activeArticle.createdAt}</span>
          </div>

          <h2 className="news-article__title">{activeArticle.title}</h2>

          {activeArticle.coverImage && (
            <img
              src={activeArticle.coverImage}
              alt={activeArticle.title}
              className="news-article__img"
            />
          )}

          <p className="news-card__summary" style={{ fontWeight: 700 }}>
            {activeArticle.summary}
          </p>

          <div className="news-article__content">{activeArticle.content}</div>
        </article>
      ) : (
        <>
          <div className="news-filter-bar">
            <div className="news-cats" role="tablist" aria-label="Chuyên mục tin">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`news-cat-btn ${
                    selectedCategory === cat ? 'news-cat-btn--active' : ''
                  }`}
                >
                  {cat === 'all' ? 'Tất cả tin' : cat}
                </button>
              ))}
            </div>

            <input
              type="text"
              className="auth-field__input"
              style={{ maxWidth: 260 }}
              placeholder="Tìm bài viết tin tức..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          {filteredArticles.length === 0 ? (
            <div className="news-article">
              <p style={{ margin: 0 }}>
                Chưa có bài viết nào phù hợp với bộ lọc hiện tại.
              </p>
            </div>
          ) : (
            <div className="news-grid">
              {filteredArticles.map((article) => (
                <article key={article.id} className="news-card">
                  <div>
                    {article.coverImage ? (
                      <img
                        src={article.coverImage}
                        alt={article.title}
                        className="news-card__cover"
                      />
                    ) : (
                      <div className="news-card__placeholder" aria-hidden="true">
                        📰
                      </div>
                    )}

                    <div className="news-card__body">
                      <div className="news-card__meta">
                        <span className="news-card__cat">
                          {article.category}
                        </span>
                        <span>{article.createdAt}</span>
                      </div>

                      <h2 className="news-card__title">{article.title}</h2>
                      <p className="news-card__summary">{article.summary}</p>
                    </div>
                  </div>

                  <div className="news-card__footer">
                    <button
                      type="button"
                      className="news-read-btn"
                      onClick={() => {
                        setSelectedArticleId(article.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Đọc chi tiết →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
// #endregion