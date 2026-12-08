const { connectDB } = require('../config/db');
const { seedDefaultsIfEmpty } = require('../services/seedService');

(async () => {
  try {
    await connectDB();
    await seedDefaultsIfEmpty();
    console.log('[Seed] Database defaults and sample pharmacy data verified.');
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Failed:', err);
    process.exit(1);
  }
})();
