const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new Error('Community photo must be a JPEG, PNG, or WebP image.'));
      return;
    }
    callback(null, true);
  },
}).single('image');

const uploadCommunityPhoto = (req, res, next) => {
  upload(req, res, error => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    return next();
  });
};

module.exports = { uploadCommunityPhoto };
