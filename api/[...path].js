const env = require('../backend/config/env');
const { connectDB } = require('../backend/config/db');
const { getActiveDbMode } = require('../backend/models/modelFactory');
const { seedDefaultsIfEmpty } = require('../backend/services/seedService');
const { createApp } = require('../backend/server');

let initialization;

async function initialize() {
  if (env.DB_MODE !== 'mongodb') {
    throw new Error('Set DB_MODE=mongodb in Vercel environment variables.');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 characters.');
  }
  if (!process.env.ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_PASSWORD in Vercel environment variables.');
  }

  await connectDB();
  if (getActiveDbMode() !== 'mongodb') {
    throw new Error('The Vercel API requires a reachable MongoDB database.');
  }
  await seedDefaultsIfEmpty();
}

function ensureInitialized(_req, _res, next) {
  if (!initialization) {
    initialization = initialize().catch((error) => {
      initialization = null;
      throw error;
    });
  }
  initialization.then(() => next(), next);
}

module.exports = createApp({ beforeRequest: ensureInitialized });