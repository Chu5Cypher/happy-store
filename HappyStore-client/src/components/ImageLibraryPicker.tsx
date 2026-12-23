import { useId, useRef, useState } from 'react';
import { apiRequest, getErrorMessage } from '../services/api';
import { resolvePublicAssetUrl } from '../utils/publicAssetUrl';
import './ImageLibraryPicker.css';

interface ImageLibraryPickerProps {
  label: string;
  value: string;
  onChange: (imageUrl: string) => void;
  disabled?: boolean;
}

interface ExistingImage {
  path: string;
  sha256: string;
}

interface ExistingFileHandle {
  getFile(): Promise<File>;
  createWritable(): Promise<{
    write(data: File): Promise<void>;
    close(): Promise<void>;
  }>;
}

interface ExistingDirectoryHandle {
  name: string;
  getDirectoryHandle(
    name: string,
    options?: { create?: boolean }
  ): Promise<ExistingDirectoryHandle>;
  getFileHandle(
    name: string,
    options?: { create?: boolean }
  ): Promise<ExistingFileHandle>;
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    mode?: 'read' | 'readwrite';
  }) => Promise<ExistingDirectoryHandle>;
}

async function detectImageExtension(file: File): Promise<string | null> {
  const header = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...header.slice(start, end));

  if (
    header.length >= 8 &&
    header.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10'
  ) {
    return file.type && file.type !== 'image/png' ? null : 'png';
  }
  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return file.type && file.type !== 'image/jpeg' ? null : 'jpg';
  }
  if (header.length >= 6 && ['GIF87a', 'GIF89a'].includes(ascii(0, 6))) {
    return file.type && file.type !== 'image/gif' ? null : 'gif';
  }
  if (
    header.length >= 12 &&
    ascii(0, 4) === 'RIFF' &&
    ascii(8, 12) === 'WEBP'
  ) {
    return file.type && file.type !== 'image/webp' ? null : 'webp';
  }
  if (
    header.length >= 12 &&
    ascii(4, 8) === 'ftyp' &&
    /avif|avis/.test(ascii(8, header.length))
  ) {
    return file.type && file.type !== 'image/avif' ? null : 'avif';
  }
  return null;
}

function safeImageFilename(name: string, extension: string) {
  const baseName = name
    .replace(/\.[^.]*$/, '')
    .replace(/[<>:"/\\|?*]/g, '-')
    .split('')
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .replace(/[. ]+$/g, '')
    .trim()
    .slice(0, 100);
  if (!baseName) throw new Error('Tên file ảnh không hợp lệ.');
  return `${baseName}.${extension}`;
}

async function identicalFiles(first: File, second: File) {
  if (first.size !== second.size) return false;
  const [firstBytes, secondBytes] = await Promise.all([
    first.arrayBuffer(),
    second.arrayBuffer(),
  ]);
  const firstView = new Uint8Array(firstBytes);
  const secondView = new Uint8Array(secondBytes);
  return firstView.every((byte, index) => byte === secondView[index]);
}

async function findImagesDirectory(
  root: ExistingDirectoryHandle
): Promise<ExistingDirectoryHandle> {
  if (root.name === 'images') return root;
  if (root.name === 'public') {
    return root.getDirectoryHandle('images');
  }
  if (root.name === 'HappyStore-client') {
    return (await root.getDirectoryHandle('public')).getDirectoryHandle('images');
  }
  return (
    await (
      await root.getDirectoryHandle('HappyStore-client')
    ).getDirectoryHandle('public')
  ).getDirectoryHandle('images');
}

export function ImageLibraryPicker({
  label,
  value,
  onChange,
  disabled = false,
}: ImageLibraryPickerProps) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<ExistingImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [externalFile, setExternalFile] = useState<File | null>(null);

  async function loadImages(signal?: AbortSignal) {
    setLoading(true);
    setError('');
    try {
      const result = await apiRequest<{ images: ExistingImage[] }>('/images', {
        signal,
      });
      setImages(result.images);
      return result.images;
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
        setError(getErrorMessage(cause));
      }
      return null;
    } finally {
      setLoading(false);
    }
  }

  function openLibrary() {
    setIsOpen(true);
    void loadImages();
  }

  async function chooseExistingImage(imageUrl: string) {
    const currentImages = await loadImages();
    if (!currentImages) return;
    if (!currentImages.some((image) => image.path === imageUrl)) {
      setError('Ảnh này không còn tồn tại trong thư mục images. Hãy tải lại danh sách.');
      return;
    }
    onChange(imageUrl);
    setIsOpen(false);
    setExternalFile(null);
  }

  async function importExternalImage() {
    if (!externalFile) return;
    const directoryPicker = (window as DirectoryPickerWindow).showDirectoryPicker;
    if (!directoryPicker) {
      setError('Trình duyệt không hỗ trợ chọn thư mục. Hãy dùng Chrome hoặc Edge mới nhất.');
      return;
    }

    setImporting(true);
    setError('');
    try {
      const projectFolder = await directoryPicker({ mode: 'readwrite' });
      const imagesFolder = await findImagesDirectory(projectFolder);
      const currentImages = await loadImages();
      if (!currentImages) {
        throw new Error('Không thể kiểm tra thư viện ảnh hiện có.');
      }
      const externalHash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest('SHA-256', await externalFile.arrayBuffer())
        )
      )
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
      const duplicateImage = currentImages.find(
        (image) => image.sha256 === externalHash
      );
      if (duplicateImage) {
        onChange(duplicateImage.path);
        setExternalFile(null);
        setIsOpen(false);
        return;
      }

      const extension = await detectImageExtension(externalFile);
      if (!extension) {
        throw new Error('Nội dung file không phải ảnh PNG, JPEG, GIF, WebP hoặc AVIF hợp lệ.');
      }
      const filename = safeImageFilename(externalFile.name, extension);
      let existingFile: ExistingFileHandle | undefined;

      try {
        existingFile = await imagesFolder.getFileHandle(filename);
      } catch (cause) {
        if (!(cause instanceof DOMException && cause.name === 'NotFoundError')) {
          throw cause;
        }
      }

      if (existingFile) {
        const existing = await existingFile.getFile();
        if (!(await identicalFiles(existing, externalFile))) {
          throw new Error(
            `Đã có file "${filename}" nhưng nội dung khác. Hãy đổi tên ảnh rồi chọn lại.`
          );
        }
      } else {
        const destination = await imagesFolder.getFileHandle(filename, {
          create: true,
        });
        const writable = await destination.createWritable();
        await writable.write(externalFile);
        await writable.close();
      }

      const imageUrl = `/images/${filename}`;
      const updatedImages = await loadImages();
      if (!updatedImages?.some((image) => image.path === imageUrl)) {
        throw new Error(
          'Đã lưu ảnh vào thư mục đã chọn nhưng máy chủ chưa thấy file. Hãy chắc chắn bạn chọn đúng thư mục public/images của dự án.'
        );
      }
      onChange(imageUrl);
      setExternalFile(null);
      setIsOpen(false);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setImporting(false);
    }
  }

  async function handleFileChange(file: File | undefined) {
    setError('');
    if (!file) return;
    if (!(await detectImageExtension(file))) {
      setError('Hãy chọn file ảnh PNG, JPEG, GIF, AVIF hoặc WebP hợp lệ.');
      return;
    }
    setExternalFile(file);
  }

  const selectedImage = images.some((image) => image.path === value)
    ? value
    : '';

  return (
    <div className="image-library-picker">
      <label className="auth-field__label" htmlFor={inputId}>
        {label}
      </label>
      <button
        id={inputId}
        className="admin-mini-btn"
        type="button"
        onClick={openLibrary}
        disabled={disabled}
      >
        Mở thư mục images
      </button>
      <span className="image-library-picker__current">
        {selectedImage || (value ? 'Ảnh hiện tại không có trong thư mục images' : 'Chưa chọn ảnh')}
      </span>
      {selectedImage && (
        <img
          className="image-library-picker__preview"
          src={resolvePublicAssetUrl(selectedImage)}
          alt="Ảnh đã chọn"
        />
      )}

      {isOpen && (
        <div
          className="image-library-picker__backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !importing) {
              setIsOpen(false);
              setExternalFile(null);
            }
          }}
        >
          <section
            className="image-library-picker__dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${inputId}-dialog-title`}
          >
            <header className="image-library-picker__header">
              <h3 id={`${inputId}-dialog-title`}>Thư viện ảnh dự án</h3>
              <button
                type="button"
                className="admin-mini-btn"
                onClick={() => setIsOpen(false)}
                disabled={importing}
                aria-label="Đóng thư viện ảnh"
              >
                Đóng
              </button>
            </header>
            <p className="image-library-picker__description">
              Chọn ảnh có sẵn trong `public/images`, hoặc chọn ảnh ngoài dự án
              rồi lưu vào thư mục này.
            </p>
            {error && (
              <p className="image-library-picker__error" role="alert">
                {error}
              </p>
            )}
            {loading ? (
              <p>Đang kiểm tra các ảnh trong thư mục dự án...</p>
            ) : images.length === 0 ? (
              <p>Không tìm thấy ảnh hiện có trong thư mục images.</p>
            ) : (
              <div className="image-library-picker__grid">
                {images.map((image) => (
                  <button
                    key={image.path}
                    className={`image-library-picker__item ${
                      image.path === value
                        ? 'image-library-picker__item--selected'
                        : ''
                    }`}
                    type="button"
                    onClick={() => void chooseExistingImage(image.path)}
                    disabled={importing}
                  >
                    <img src={resolvePublicAssetUrl(image.path)} alt="" />
                    <span>{image.path.replace(/^\/images\//, '')}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="image-library-picker__external">
              <input
                ref={fileInput}
                className="image-library-picker__file-input"
                type="file"
                accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  void handleFileChange(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <button
                type="button"
                className="admin-mini-btn"
                onClick={() => fileInput.current?.click()}
                disabled={importing}
              >
                Chọn ảnh ngoài thư mục images
              </button>
              {externalFile && (
                <>
                  <span>{externalFile.name}</span>
                  <button
                    type="button"
                    className="admin-mini-btn admin-mini-btn--dark"
                    onClick={() => void importExternalImage()}
                    disabled={importing}
                  >
                    {importing
                      ? 'Đang kiểm tra và lưu...'
                      : 'Chọn thư mục dự án và lưu ảnh'}
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
