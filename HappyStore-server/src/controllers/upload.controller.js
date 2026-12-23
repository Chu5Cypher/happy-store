import { savePublicImage } from '../services/publicImageStorage.js';

export async function uploadImage(req, res) {
  const imageUrl = await savePublicImage(req.file.buffer, req.file.mimetype);
  res.status(201).json({ imageUrl });
}
