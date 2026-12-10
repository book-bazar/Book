const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadDir = path.join(__dirname, '..', 'uploads', 'books');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const safeBase = (path.basename(file.originalname || 'file', extension) || 'book')
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .toLowerCase();

    cb(null, `${Date.now()}-${Math.round(Math.random() * 1000000000)}-${safeBase}${extension}`);
  },
});

const uploadBookFiles = multer({
  storage,
  limits: { fileSize: 75 * 1024 * 1024 },
});

const uploadFields = [
  { name: 'book', maxCount: 1 },
  { name: 'preview', maxCount: 1 },
  { name: 'cover', maxCount: 1 },
  { name: 'backCover', maxCount: 1 },
  { name: 'drm', maxCount: 1 },
  { name: 'copyrights', maxCount: 1 },
];

module.exports = { uploadBookFiles, uploadFields };
