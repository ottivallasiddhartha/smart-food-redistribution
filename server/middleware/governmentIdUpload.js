const multer = require('multer');
const { IMAGE_MIME_TYPES } = require('../services/governmentIdService');

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return callback(new Error('Upload a JPEG, PNG, or WebP image.'));
    }
    callback(null, true);
  },
});

const governmentIdUpload = (req, res, next) => {
  upload.single('governmentIdDocument')(req, res, (error) => {
    if (!error) return next();

    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Government ID image must be 5 MB or smaller.'
      : error.message;
    return res.status(400).json({ success: false, message });
  });
};

module.exports = governmentIdUpload;
