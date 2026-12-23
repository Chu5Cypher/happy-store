import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getErrorMessage } from '../services/api';
import {
  getMySupportMessages,
  mergeSupportMessages,
  sendSupportMessage,
  type SupportMessage,
} from '../services/supportService';
import { useStore } from './Layout';
import './ContactWidget.css';

const QUICK_TOPICS = [
  'Tư vấn đồ chơi theo độ tuổi',
  'Kiểm tra tình trạng đơn hàng',
  'Góp ý / Phản hồi dịch vụ',
];

function formatMessageTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
}

export function ContactWidget() {
  const { currentUser, openAuth } = useStore();
  const isCustomer = currentUser?.role === 'customer';
  const currentUserId = currentUser?.id;
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState(QUICK_TOPICS[0]);
  const [draftText, setDraftText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<{
    userId: number | null;
    messages: SupportMessage[];
    error: string;
  }>({ userId: null, messages: [], error: '' });
  const messages =
    history.userId === currentUser?.id ? history.messages : [];
  const loading = isCustomer && history.userId !== currentUserId;
  const errorMsg = history.userId === currentUserId ? history.error : '';
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen || !isCustomer || currentUserId === undefined) return;

    let active = true;
    let requestInFlight = false;
    const controller = new AbortController();
    const loadMessages = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      try {
        const latest = await getMySupportMessages(controller.signal);
        if (active) {
          setHistory((previous) => ({
            userId: currentUserId,
            messages:
              previous.userId === currentUserId
                ? mergeSupportMessages(previous.messages, latest)
                : latest,
            error: '',
          }));
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setHistory({
            userId: currentUserId,
            messages: [],
            error: getErrorMessage(error),
          });
        }
      } finally {
        requestInFlight = false;
      }
    };

    void loadMessages();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadMessages();
    }, 3000);
    const handleFocus = () => void loadMessages();
    window.addEventListener('focus', handleFocus);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isOpen, isCustomer, currentUserId]);

  useEffect(() => {
    if (isOpen) listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.messages, isOpen]);

  const handleSendMessage = async (event: FormEvent) => {
    event.preventDefault();
    setHistory((previous) => ({
      ...previous,
      error: '',
    }));
    setStatusMsg('');
    const text = draftText.trim();
    if (!text) {
      setHistory((previous) => ({
        ...previous,
        error: 'Vui lòng nhập nội dung tin nhắn.',
      }));
      return;
    }

    setSending(true);
    try {
      const result = await sendSupportMessage({
        text,
        topic: selectedTopic,
      });
      setHistory((previous) => {
        const previousMessages =
          previous.userId === currentUserId ? previous.messages : [];
        return {
          userId: currentUserId ?? null,
          messages: mergeSupportMessages(previousMessages, [result.message]),
          error: '',
        };
      });
      setDraftText('');
      setStatusMsg(
        result.emailNotification === 'sent'
          ? 'Tin nhắn đã lưu và email thông báo đã gửi đến cửa hàng.'
          : result.emailNotification === 'failed'
            ? 'Tin nhắn đã lưu nhưng email thông báo gặp lỗi; cửa hàng vẫn xem được trong hộp thư hỗ trợ.'
            : 'Tin nhắn đã lưu; email thông báo chưa được cấu hình, cửa hàng vẫn xem được trong hộp thư hỗ trợ.'
      );
    } catch (error) {
      setHistory((previous) => ({
        ...previous,
        error: getErrorMessage(error),
      }));
    } finally {
      setSending(false);
    }
  };

  if (currentUser?.role === 'admin') return null;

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
                <span>Đồng bộ tin nhắn trực tuyến</span>
              </div>
              <h2 className="contact-dialog__title">Nhắn Tin Cho HappyStore</h2>
            </div>
            <button
              type="button"
              className="contact-dialog__close"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng hộp thoại liên hệ"
            >
              ✕
            </button>
          </header>

          {isCustomer ? (
            <>
              <div
                className="contact-dialog__messages"
                aria-live="polite"
                aria-busy={loading}
              >
                {loading && messages.length === 0 && (
                  <p className="contact-dialog__empty">Đang tải lịch sử chat...</p>
                )}
                {!loading && messages.length === 0 && !errorMsg && (
                  <p className="contact-dialog__empty">
                    Chưa có tin nhắn. Hãy gửi câu hỏi để bắt đầu trò chuyện.
                  </p>
                )}
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`contact-msg contact-msg--${
                      message.senderRole === 'customer' ? 'customer' : 'shop'
                    }`}
                  >
                    <div className="contact-msg__meta">
                      <strong>
                        {message.senderRole === 'customer'
                          ? currentUser.fullName
                          : 'CSKH HappyStore'}
                      </strong>
                      <time dateTime={message.createdAt}>
                        {formatMessageTime(message.createdAt)}
                      </time>
                    </div>
                    {message.topic && (
                      <div className="contact-msg__topic">
                        Chủ đề: {message.topic}
                      </div>
                    )}
                    <p className="contact-msg__bubble">{message.text}</p>
                  </div>
                ))}
                <div ref={listEndRef} />
              </div>

              <form className="contact-dialog__form" onSubmit={handleSendMessage}>
                <select
                  className="contact-dialog__select"
                  aria-label="Chọn chủ đề tin nhắn"
                  value={selectedTopic}
                  onChange={(event) => setSelectedTopic(event.target.value)}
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
                {statusMsg && (
                  <div className="contact-dialog__status-message" role="status">
                    {statusMsg}
                  </div>
                )}
                <div className="contact-dialog__composer">
                  <textarea
                    rows={2}
                    maxLength={4000}
                    className="contact-dialog__textarea"
                    placeholder="Nhập tin nhắn hoặc phản hồi của bạn..."
                    value={draftText}
                    onChange={(event) => setDraftText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                  />
                  <button
                    type="submit"
                    className="contact-dialog__send"
                    disabled={sending}
                  >
                    {sending ? 'Đang gửi...' : 'Gửi'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="contact-dialog__login">
              <p>Đăng nhập tài khoản khách hàng để gửi tin và xem lịch sử chat.</p>
              <button
                type="button"
                className="contact-dialog__send"
                onClick={() => openAuth('login')}
              >
                Đăng nhập
              </button>
            </div>
          )}
        </section>
      )}

      <button
        type="button"
        className={`contact-fab ${isOpen ? 'contact-fab--active' : ''}`}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-expanded={isOpen}
        aria-label="Liên hệ với HappyStore"
      >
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
