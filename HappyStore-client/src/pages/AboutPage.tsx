// #region Imports & Types
import './AboutPage.css';

interface AboutPageProps {
  onGoProducts?: () => void;
  onGoHome?: () => void;
}
// #endregion

// #region Page Data
const HIGHLIGHTS = [
  {
    value: '1 - 12+ Tuổi',
    label: 'Phân loại rõ ràng theo từng giai đoạn phát triển & sưu tầm',
  },
  {
    value: 'Mã chuẩn MHSP',
    label: 'Tra cứu nhanh mô hình, lắp ghép, đồ chơi trí tuệ & cho bé',
  },
  {
    value: '100% Kiểm duyệt',
    label: 'Ưu tiên chất liệu an toàn, bo viền kỹ và thông tin minh bạch',
  },
  {
    value: '08:30 – 21:00',
    label: 'Hỗ trợ tư vấn chọn quà & đơn hàng mỗi ngày',
  },
];

const CORE_VALUES = [
  {
    tag: 'AN TOÀN TRƯỚC TIÊN',
    title: 'Chất liệu thân thiện & bền bỉ',
    desc: 'Chọn lọc kỹ lưỡng từng dòng sản phẩm cho trẻ nhỏ và người sưu tầm, hạn chế góc cạnh sắc nhọn để bé chơi thoải mái mỗi ngày.',
  },
  {
    tag: 'HỌC MÀ CHƠI',
    title: 'Kích thích sáng tạo & tư duy',
    desc: 'Từ bộ xếp hình, mô hình lắp ghép đến trò chơi phản xạ và logic, giúp bé rèn sự tập trung, khéo léo và trí tưởng tượng.',
  },
  {
    tag: 'SƯU TẦM CHẤT',
    title: 'Góc trưng bày đậm cá tính',
    desc: 'Mang đến các mẫu xe, mô hình và phiên bản nổi bật theo phong cách Bold Play rõ ràng, dễ tìm mã và dễ chọn lựa.',
  },
];

const COMMITMENTS = [
  'Thông tin mã sản phẩm, mức giá, tình trạng tồn kho và nhiều góc chụp hiển thị rõ ràng trước khi đặt.',
  'Hỗ trợ tìm nhanh theo tên đồ chơi, mã sản phẩm, nhóm danh mục, khoảng giá hoặc khung độ tuổi.',
  'Đóng gói cẩn thận, kiểm tra đầy đủ chi tiết trước khi giao đến tay khách hàng.',
];
// #endregion

// #region AboutPage Component
export function AboutPage({ onGoProducts, onGoHome }: AboutPageProps) {
  return (
    <div className="about-page">
      {/* Hero Section */}
      <section className="about-hero" aria-label="Giới thiệu HappyStore">
        <div className="about-hero__content">
          <span className="about-hero__badge">VỀ HAPPYSTORE • BOLD PLAY</span>
          <h1 className="about-hero__title">
            Không gian đồ chơi sáng tạo &amp; sưu tầm tại <span>HappyStore</span>
          </h1>
          <p className="about-hero__desc">
            HappyStore được xây dựng với mong muốn mang đến những món đồ chơi an
            toàn, giàu tính khám phá cho trẻ nhỏ cùng các mẫu mô hình sưu tầm
            nổi bật cho người yêu thích sáng tạo và trưng bày.
          </p>

          <div className="about-hero__actions">
            <button
              type="button"
              onClick={onGoProducts}
              className="about-btn about-btn--primary"
            >
              Khám phá sản phẩm
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="about-btn about-btn--secondary"
            >
              Về trang chủ
            </button>
          </div>
        </div>

        <aside className="about-hero__card" aria-label="Điểm nổi bật">
          <div className="about-hero__card-label">PHONG CÁCH VẬN HÀNH</div>
          <div className="about-hero__card-value">Rõ ràng • Nhanh gọn</div>
          <p className="about-hero__card-text">
            Tìm đúng món đồ chơi theo độ tuổi, mã sản phẩm hoặc ưu đãi chỉ trong
            vài thao tác.
          </p>
        </aside>
      </section>

      {/* Stats Grid */}
      <section className="about-stats" aria-label="Con số nổi bật">
        {HIGHLIGHTS.map((item) => (
          <div key={item.value} className="about-stat-box">
            <div className="about-stat-box__num">{item.value}</div>
            <div className="about-stat-box__label">{item.label}</div>
          </div>
        ))}
      </section>

      {/* Core Values */}
      <section className="about-section" aria-label="Giá trị cốt lõi">
        <div className="about-section__head">
          <h2 className="about-section__title">Giá Trị Cốt Lõi</h2>
          <span className="about-section__sub">
            Nền tảng cho từng sản phẩm lên kệ HappyStore
          </span>
        </div>

        <div className="about-values-grid">
          {CORE_VALUES.map((val) => (
            <article key={val.title} className="about-value-card">
              <span className="about-value-card__tag">{val.tag}</span>
              <h3 className="about-value-card__title">{val.title}</h3>
              <p className="about-value-card__desc">{val.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Commitments & Contact */}
      <section className="about-section" aria-label="Cam kết và liên hệ">
        <div className="about-section__head">
          <h2 className="about-section__title">Cam Kết &amp; Hỗ Trợ</h2>
        </div>

        <div className="about-bottom-grid">
          <ul className="about-list">
            {COMMITMENTS.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>

          <div className="about-contact-box">
            <strong>Thông tin liên hệ HappyStore</strong>
            <div>
              <strong>Hotline:</strong> 0909 123 456
            </div>
            <div>
              <strong>Email:</strong> cskh@happystore.vn
            </div>
            <div>
              <strong>Giờ mở cửa:</strong> 08:30 – 21:00
            </div>
            <div>
              <strong>Địa chỉ:</strong> Quận 1, TP. Hồ Chí Minh
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
// #endregion