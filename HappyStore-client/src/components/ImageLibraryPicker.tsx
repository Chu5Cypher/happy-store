import { useEffect, useId, useState } from 'react';
import { apiRequest, getErrorMessage } from '../services/api';
import { resolvePublicAssetUrl } from '../utils/publicAssetUrl';
import './ImageLibraryPicker.css';

interface ImageLibraryPickerProps {
  label: string;
  value: string;
  onChange: (imageUrl: string) => void;
  disabled?: boolean;
  required?: boolean;
}

export function ImageLibraryPicker({
  label,
  value,
  onChange,
  disabled = false,
  required = false,
}: ImageLibraryPickerProps) {
  const inputId = useId();
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest<{ images: string[] }>('/images', { signal: controller.signal })
      .then((result) => {
        if (active) setImages(result.images);
      })
      .catch((cause: unknown) => {
        if (active) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const selectedImage = images.includes(value) ? value : '';

  return (
    <div className="image-library-picker">
      <label className="auth-field__label" htmlFor={inputId}>
        {label}
      </label>
      <select
        id={inputId}
        className="auth-field__input"
        value={selectedImage}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || loading}
        required={required}
      >
        <option value="">
          {loading ? 'Đang đọc thư mục images...' : 'Chọn ảnh có sẵn'}
        </option>
        {images.map((image) => (
          <option key={image} value={image}>
            {image}
          </option>
        ))}
      </select>
      {value && !loading && !selectedImage && (
        <span className="image-library-picker__notice">
          Ảnh đang gắn không có trong thư mục images. Hãy chọn ảnh có sẵn để thay.
        </span>
      )}
      {!loading && !error && images.length === 0 && (
        <span className="image-library-picker__notice">
          Không tìm thấy ảnh nào trong thư mục images.
        </span>
      )}
      {error && (
        <span className="image-library-picker__error" role="alert">
          Không tải được danh sách ảnh: {error}
        </span>
      )}
      {selectedImage && (
        <img
          className="image-library-picker__preview"
          src={resolvePublicAssetUrl(selectedImage)}
          alt="Ảnh đã chọn"
        />
      )}
    </div>
  );
}
