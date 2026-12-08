const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');

const subdirs = ['medicines', 'categories', 'prescriptions', 'store'];
for (const dir of subdirs) {
  const fullPath = path.join(env.UPLOADS_DIR, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
}

function createUploader({ folder = 'medicines', allowPdf = false, maxSizeMb = 5 }) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dest = path.join(env.UPLOADS_DIR, folder);
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  });

  const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const allowedTypes = allowPdf ? [...allowedImageTypes, 'application/pdf'] : allowedImageTypes;

  const fileFilter = (_req, file, cb) => {
    if (!allowedTypes.includes(file.mimetype)) {
      const err = new Error(
        allowPdf
          ? 'Only JPG, PNG, WEBP, GIF images or PDF files are allowed'
          : 'Only JPG, PNG, WEBP, or GIF image files are allowed'
      );
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
  });
}

module.exports = {
  uploadMedicineImage: createUploader({ folder: 'medicines', allowPdf: false, maxSizeMb: process.env.VERCEL === '1' ? 3 : 5 }),
  uploadCategoryImage: createUploader({ folder: 'categories', allowPdf: false, maxSizeMb: process.env.VERCEL === '1' ? 3 : 5 }),
  uploadPrescriptionFile: createUploader({ folder: 'prescriptions', allowPdf: true, maxSizeMb: process.env.VERCEL === '1' ? 3 : 10 }),
  uploadStoreLogo: createUploader({ folder: 'store', allowPdf: false, maxSizeMb: process.env.VERCEL === '1' ? 3 : 5 }),
};
