const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isNetlify = process.env.NETLIFY === 'true';

const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  DB_MODE: (process.env.DB_MODE || 'local').toLowerCase(),
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medcare_pharmacy',
  JWT_SECRET: process.env.JWT_SECRET || 'medcare_dev_secret_change_in_production_2026_!@#',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  ADMIN_NAME: process.env.ADMIN_NAME || 'Dr. Aarav Sharma',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@medcare.in',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'Admin@MedCare2026',
  ADMIN_PHONE: process.env.ADMIN_PHONE || '9876543210',
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || 'medcare_webhook_dev_secret',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'MedCare Pharmacy <no-reply@medcare.in>',
  DATA_DIR: isNetlify ? '/tmp/medcare-data' : path.resolve(__dirname, '../data'),
  UPLOADS_DIR: isNetlify ? '/tmp/medcare-uploads' : path.resolve(__dirname, '../uploads'),
};

module.exports = env;
