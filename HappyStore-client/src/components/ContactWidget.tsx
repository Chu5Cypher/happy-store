// #region Imports & Types
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStore } from './Layout';
import './ContactWidget.css';

interface ChatMessage {
  id: string;
  sender: 'customer' | 'shop';
  senderName: string;
  topic?: string;
  text: string;
  createdAt: string;
}

const CHAT_STORAGE_KEY = 'happystore_support_chat_v1';

const QUICK_TOPICS = [
  'Tư vấn đồ chơi theo độ tuổi',
  'Kiểm tra tình trạng đơn hàng',
  'Góp ý / Phản hồi dịch vụ',
];

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'msg_welcome',
  sender: 'shop',
  senderName: 'CSKH HappyStore',
  text: 'Xin chào! HappyStore có thể hỗ trợ gì cho bạn và bé hôm nay?',
  createdAt: formatTimeNow(),
};

function readChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [WELCOME_MESSAGE];
    const parsed = JSON.parse(raw) as ChatMessage[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [WELCOME_MESSAGE];
  } catch {
    return [WELCOME_MESSAGE];
  }
}

function saveChatHistory(messages: ChatMessage[]) {
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}
// #endregion

// #region ContactWidget Component
export function ContactWidget() {
  const { currentUser } = useStore();

  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [senderName, setSenderName] = useState(currentUser?.fullName ?? '');
  const [contactInfo, setContactInfo] = useState(
    currentUser?.phone || currentUser?.email || ''
  );
  const [selectedTopic, setSelectedTopic] = useState(QUICK_TOPICS[0]);
  const [draftText, setDraftText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(readChatHistory);

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (currentUser?.fullName) {
      setSenderName(currentUser.fullName);
    }
    if (currentUser?.phone || currentUser?.email) {
      setContactInfo(currentUser.phone || currentUser.email);
    }
  }, [currentUser]);

  useEffect(() => {
    saveChatHistory(messages);
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) setHasUnread(false);
      return next;
    });
  };

  const handleSendMessage = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanText = draftText.trim();
    if (!cleanText) {
      setErrorMsg('Vui lòng nhập nội dung phản hồi gửi tới shop.');
      return;
    }

    const displayName = senderName.trim() || 'Khách ghé thăm';
    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      sender: 'customer',
      senderName: contactInfo.trim()
        ? `${displayName} (${contactInfo.trim()})`
        : displayName,
      topic: selectedTopic,
      text: cleanText,
      createdAt: formatTimeNow(),
    };

    const autoReply: ChatMessage = {
      id: `msg_reply_${Date.now() + 1}`,
      sender: 'shop',
      senderName: 'CSKH HappyStore',
      text: `Cảm ơn ${displayName}! Shop đã nhận được phản hồi về "${selectedTopic}" và sẽ phản hồi qua ${
        contactInfo.trim() || 'khung chat này'
      } trong ít phút.`,
      createdAt: formatTimeNow(),
    };

    setMessages((prev) => [...prev, userMsg, autoReply]);
    setDraftText('');
  };

  const handleClearChat = () => {
    const reset = [{ ...WELCOME_MESSAGE, createdAt: formatTimeNow() }];
    setMessages(reset);
    saveChatHistory(reset);
  };

  return (
    <div className="contact-widget">
      {isOpen && (
        <section
          className="contact-dialog"
          aria-label="Hộp thoại liên hệ và phản hồi với HappyStore"
        >
          <header className="contact-dialog__header">
            <div>
              <div className="contact-dialog__status">
                <span className="contact-dialog__dot" />
                <span>Hỗ trợ trực tuyến</span>
              </div>
              <h2 className="contact-dialog__title">Nhắn Tin Cho HappyStore</h2>
            </div>

            <div className="contact-dialog__actions">
              <button
                type="button"
                className="contact-dialog__clear"
                onClick={handleClearChat}
                title="Xóa lịch sử trò chuyện"
              >
                Làm mới
              </button>
              <button
                type="button"
                className="contact-dialog__close"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng hộp thoại liên hệ"
              >
                ✕
              </button>
            </div>
          </header>

          {/* Danh sách tin nhắn */}
          <div className="contact-dialog__messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`contact-msg contact-msg--${msg.sender}`}
              >
                <div className="contact-msg__meta">
                  <strong>{msg.senderName}</strong>
                  <span>{msg.createdAt}</span>
                </div>
                {msg.topic && (
                  <div className="contact-msg__topic">Chủ đề: {msg.topic}</div>
                )}
                <p className="contact-msg__bubble">{msg.text}</p>
              </div>
            ))}
            <div ref={listEndRef} />
          </div>

          {/* Form gửi phản hồi */}
          <form className="contact-dialog__form" onSubmit={handleSendMessage}>
            <div className="contact-dialog__row">
              <input
                type="text"
                className="contact-dialog__input"
                placeholder="Tên của bạn"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
              <input
                type="text"
                className="contact-dialog__input"
                placeholder="SĐT hoặc Email"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
              />
            </div>

            <select
              className="contact-dialog__select"
              aria-label="Chọn chủ đề phản hồi"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
            >
              {QUICK_TOPICS.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>

            {errorMsg && (
              <div className="contact-dialog__error" role="alert">
                {errorMsg}
              </div>
            )}

            <div className="contact-dialog__composer">
              <textarea
                rows={2}
                className="contact-dialog__textarea"
                placeholder="Nhập tin nhắn hoặc phản hồi của bạn..."
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage(e);
                  }
                }}
              />
              <button type="submit" className="contact-dialog__send">
                Gửi
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Nút Icon Liên Hệ Nổi */}
      <button
        type="button"
        className={`contact-fab ${isOpen ? 'contact-fab--active' : ''}`}
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-label="Liên hệ với HappyStore"
      >
        {hasUnread && !isOpen && <span className="contact-fab__badge">1</span>}
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span className="contact-fab__label">Liên hệ shop</span>
      </button>
    </div>
  );
}
// #endregion