import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { savePublicImage } from '../src/services/publicImageStorage.js';

test('stores a recognized image under the configured public images directory', async () => {
  const root = await mkdtemp(join(tmpdir(), 'happystore-images-'));
  try {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const imageUrl = await savePublicImage(png, 'image/png', root);
    const filename = imageUrl.split('/').pop();

    assert.match(imageUrl, /^\/images\/uploads\/[0-9a-f-]+\.png$/i);
    assert.deepEqual(await readFile(join(root, 'uploads', filename)), png);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('rejects spoofed image content and mismatched MIME types', async () => {
  await assert.rejects(
    savePublicImage(Buffer.from('not an image'), 'image/png'),
    (error) => error.status === 400
  );
  await assert.rejects(
    savePublicImage(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      'image/jpeg'
    ),
    (error) => error.status === 400
  );
});
