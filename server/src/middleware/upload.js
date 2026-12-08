import multer from 'multer';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      const error = new Error(
        'Unsupported image type. Please upload a JPEG, PNG, or WebP image.'
      );
      error.statusCode = 400;
      return cb(error);
    }
    return cb(null, true);
  },
});

export function uploadSingleImage(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Image file size must not exceed 5 MB.',
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || 'Image upload failed.',
    });
  });
}
