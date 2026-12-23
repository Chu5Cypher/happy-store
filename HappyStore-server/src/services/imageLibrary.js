import { createHash } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleDirectory = dirname(fileURLToPath(import.meta.url));
const defaultImagesDirectory = resolve(
  moduleDirectory,
  '../../../HappyStore-client/public/images'
);
const IMAGE_FILE_PATTERN = /\.(?:avif|gif|jpe?g|png|svg|webp)$/i;

export async function listExistingImages(
  imagesDirectory = process.env.PUBLIC_IMAGES_DIR || defaultImagesDirectory
) {
  const images = [];

  async function visit(directory) {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT' && directory === imagesDirectory) return;
      throw error;
    }

    for (const entry of entries) {
      const filePath = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(filePath);
      } else if (entry.isFile() && IMAGE_FILE_PATTERN.test(entry.name)) {
        const pathFromImages = relative(imagesDirectory, filePath)
          .split(sep)
          .join('/');
        const content = await readFile(filePath);
        images.push({
          path: `/images/${pathFromImages}`,
          sha256: createHash('sha256').update(content).digest('hex'),
        });
      }
    }
  }

  await visit(imagesDirectory);
  return images.sort((first, second) =>
    first.path.localeCompare(second.path, 'en', { sensitivity: 'base' })
  );
}
