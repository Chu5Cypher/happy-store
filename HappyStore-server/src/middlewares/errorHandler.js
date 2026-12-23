export function notFound(req, res) {
  res.status(404).json({
    message: `Không tìm thấy ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(error, _req, res, _next) {
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'Tệp tải lên vượt quá giới hạn cho phép' });
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ message: 'Danh mục hoặc dữ liệu tham chiếu không tồn tại' });
  }
  if (error.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ message: 'Dữ liệu đang được sử dụng, không thể xóa' });
  }
  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Mã sản phẩm hoặc dữ liệu đã tồn tại' });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error('Unhandled API error', {
      name: error.name,
      code: error.code,
    });
  }

  res.status(status).json({
    message:
      status >= 500
        ? 'Lỗi máy chủ, vui lòng thử lại sau'
        : error.message,
  });
}
