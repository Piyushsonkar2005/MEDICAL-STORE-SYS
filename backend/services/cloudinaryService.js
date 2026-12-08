const cloudinary = require('cloudinary').v2;
const env = require('../config/env');

const isConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

async function storeUploadedFile(file, folder = 'medicines') {
  if (!file) return '';
  if (isConfigured) {
    try {
      const res = await cloudinary.uploader.upload(file.path, {
        folder: `medcare/${folder}`,
        resource_type: 'auto',
      });
      return res.secure_url;
    } catch (err) {
      if (process.env.NETLIFY === 'true') throw err;
      console.warn('[Cloudinary] Upload failed, using local file URL:', err.message);
    }
  }
  if (process.env.NETLIFY === 'true') {
    throw new Error('Cloudinary must be configured to persist uploaded files on Netlify.');
  }
  return `/uploads/${folder}/${file.filename}`;
}

module.exports = { storeUploadedFile, isConfigured };
