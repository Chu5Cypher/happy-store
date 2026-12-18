// #region Imports & Types
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './NewsPage.css';

export interface CustomerNewsItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  coverImage?: string;
  published: boolean;
  createdAt: string;
}

const NEWS_STORAGE_KEY = 'happystore_news_v1';

const DEFAULT_CUSTOMER_NEWS: CustomerNewsItem[] = [
  {
    id: 'news_01',
    title: 'Bộ sưu tập xe mô hình & lắp ghép mới cập bến tháng này',
    category: 'Hàng mới',
    summary:
      'Hơn 20 mẫu mô hình tỉ lệ chuẩn và bộ xếp hình sáng tạo đã lên kệ tại HappyStore.',
    content:
      'HappyStore vừa nhập về lô đồ chơi mô hình kim loại và xếp hình trí tuệ an toàn cho bé từ 3 đến 12 tuổi.\n\nCác sản phẩm đều làm từ vật liệu an toàn, góc bo tròn thân thiện với trẻ nhỏ và có sẵn hàng trong kho để giao nhanh.',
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
      '• 1 - 3 tuổi: Ưu tiên đồ chơi màu sắc tươi sáng, kích thước lớn, kích thích giác quan và vận động cầm nắm.\n• 3 - 6 tuổi: Chọn bộ xếp hình, mô hình đơn giản giúp bé nhận biết hình khối và kể chuyện sáng tạo.\n• 6 - 12 tuổi: Khám phá bộ lắp ghép chi tiết, trò chơi tư duy chiến thuật và rèn tính kiên nhẫn.',
    published: true,
    createdAt: '10/12/2026',
  },
];

function readPublishedNews(): CustomerNewsItem[] {
  try {
    const raw = localStorage.getItem(NEWS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        NEWS_STORAGE_KEY,
        JSON.stringify(DEFAULT_CUSTOMER_NEWS)
      );
      return DEFAULT_CUSTOMER_NEWS;
    }
    const parsed = JSON.parse(raw) as CustomerNewsItem[];
    if (!Array.isArray(parsed)) return DEFAULT_CUSTOMER_NEWS;
    return parsed.filter((item) => item.published !== false);
  } catch {
    return DEFAULT_CUSTOMER_NEWS;
  }
}
// #endregion

// #region NewsPage Component
export function NewsPage() {
  const [articles, setArticles] = useState<CustomerNewsItem[]>(readPublishedNews);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [keyword, setKeyword] = useState('');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null
  );

  useEffect(() => {
    setArticles(readPublishedNews());
  }, []);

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

      {activeArticle ? (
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