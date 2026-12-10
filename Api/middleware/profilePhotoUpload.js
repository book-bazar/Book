const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      callback(new Error('Profile photo must be a JPEG, PNG, or WebP image.'));
      return;
    }
    callback(null, true);
  },
}).single('photo');

const uploadProfilePhoto = (req, res, next) => {
  upload(req, res, error => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Choose a profile photo to upload.',
      });
    }
    return next();
  });
};

module.exports = { uploadProfilePhoto };
