import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError } from '../utils/HttpError.js';

const moduleDirectory = dirname(fileURLToPath(import.meta.url));
const defaultImagesDirectory = resolve(
  moduleDirectory,
  '../../../HappyStore-client/public/images'
);

function detectImage(buffer) {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    )
  ) {
    return { extension: 'png', mimeType: 'image/png' };
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }
  if (
    buffer.length >= 6 &&
    ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))
  ) {
    return { extension: 'gif', mimeType: 'image/gif' };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { extension: 'webp', mimeType: 'image/webp' };
  }
  return null;
}

export async function savePublicImage(
  buffer,
  declaredMimeType,
  imagesDirectory = process.env.PUBLIC_IMAGES_DIR || defaultImagesDirectory
) {
  const image = detectImage(buffer);
  if (!image || image.mimeType !== declaredMimeType) {
    throw new HttpError(400, 'Chỉ chấp nhận ảnh PNG, JPEG, GIF hoặc WebP hợp lệ');
  }

  const uploadDirectory = resolve(imagesDirectory, 'uploads');
  const filename = `${randomUUID()}.${image.extension}`;
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(resolve(uploadDirectory, filename), buffer, { flag: 'wx' });
  return `/images/uploads/${filename}`;
}

export { detectImage };
