import { Router } from 'express';
import multer from 'multer';
import * as uploadController from '../controllers/upload.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { HttpError } from '../utils/HttpError.js';

const router = Router();
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.mimetype)) {
      callback(new HttpError(400, 'Chỉ chấp nhận ảnh PNG, JPEG, GIF hoặc WebP'));
      return;
    }
    callback(null, true);
  },
});

function parseImageUpload(req, res, next) {
  imageUpload.single('image')(req, res, (error) => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        next(new HttpError(413, 'Ảnh tải lên không được vượt quá 8 MB'));
        return;
      }
      next(error instanceof HttpError ? error : new HttpError(400, 'Tệp ảnh tải lên không hợp lệ'));
      return;
    }
    if (!req.file) {
      next(new HttpError(400, 'Vui lòng chọn một tệp ảnh'));
      return;
    }
    next();
  });
}

router.post(
  '/images',
  requireAuth,
  requireRole('admin'),
  parseImageUpload,
  uploadController.uploadImage
);

export default router;
