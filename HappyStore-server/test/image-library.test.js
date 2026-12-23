import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { listExistingImages } from '../src/services/imageLibrary.js';

test('lists only existing image files recursively with public image paths', async () => {
  const root = await mkdtemp(join(tmpdir(), 'happystore-image-library-'));
  try {
    await mkdir(join(root, 'banners'));
    await writeFile(join(root, 'product.jpg'), 'existing');
    await writeFile(join(root, 'banners', 'home.png'), 'existing');
    await writeFile(join(root, 'notes.txt'), 'not an image');

    assert.deepEqual(await listExistingImages(root), [
      {
        path: '/images/banners/home.png',
        sha256: createHash('sha256').update('existing').digest('hex'),
      },
      {
        path: '/images/product.jpg',
        sha256: createHash('sha256').update('existing').digest('hex'),
      },
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('returns an empty list without creating a missing images directory', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'happystore-image-library-'));
  const missingDirectory = join(parent, 'images');
  try {
    assert.deepEqual(await listExistingImages(missingDirectory), []);
    await assert.rejects(access(missingDirectory), { code: 'ENOENT' });
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});
