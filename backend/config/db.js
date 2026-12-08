const mongoose = require('mongoose');
const env = require('./env');
const { setActiveDbMode, getActiveDbMode } = require('../models/modelFactory');

async function connectDB() {
  if (env.DB_MODE === 'mongodb') {
    try {
      await mongoose.connect(env.MONGO_URI, {
        serverSelectionTimeoutMS: 4000,
      });
      setActiveDbMode('mongodb');
      console.log(`[DB] Connected to MongoDB at ${env.MONGO_URI}`);
      return 'mongodb';
    } catch (err) {
      if (process.env.NETLIFY === 'true') {
        setActiveDbMode('mongodb');
        throw err;
      }
      console.warn(
        `[DB] MongoDB unavailable (${err.message}). Falling back to local JSON store in ${env.DATA_DIR}.`
      );
      setActiveDbMode('local');
      return 'local';
    }
  }
  setActiveDbMode('local');
  console.log(`[DB] Running in local-only persistent mode (${env.DATA_DIR})`);
  return getActiveDbMode();
}

module.exports = { connectDB };
