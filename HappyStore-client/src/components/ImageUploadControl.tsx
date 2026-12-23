import { useId, useState, type ChangeEvent } from 'react';
import { apiRequest, getErrorMessage } from '../services/api';
import './ImageUploadControl.css';

interface ImageUploadControlProps {
  onUploaded: (imageUrl: string) => void;
  disabled?: boolean;
}

export function ImageUploadControl({
  onUploaded,
  disabled = false,
}: ImageUploadControlProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    setError('');
    try {
      const body = new FormData();
      body.append('image', file);
      const result = await apiRequest<{ imageUrl: string }>('/uploads/images', {
        method: 'POST',
        body,
      });
      onUploaded(result.imageUrl);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="image-upload-control">
      <label className="admin-mini-btn" htmlFor={inputId}>
        {uploading ? 'Đang tải ảnh...' : 'Tải ảnh từ thiết bị'}
      </label>
      <input
        id={inputId}
        className="image-upload-control__input"
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        onChange={(event) => void handleFileChange(event)}
        disabled={disabled || uploading}
      />
      <span className="image-upload-control__hint">
        PNG, JPEG, GIF hoặc WebP; tối đa 8 MB. Ảnh lưu trong public/images/uploads.
      </span>
      {error && (
        <span className="image-upload-control__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
