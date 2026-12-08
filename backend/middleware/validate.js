function sanitizeObject(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  const cleaned = {};
  for (const [key, value] of Object.entries(obj)) {
    // Strip MongoDB operator injection keys ($gt, $where, etc.) and prototype pollution keys
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    cleaned[key] = sanitizeObject(value);
  }
  return cleaned;
}

function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(digits) || /^91[6-9]\d{9}$/.test(digits);
}

function isValidPinCode(pin) {
  return /^\d{6}$/.test(String(pin || '').trim());
}

module.exports = {
  sanitizeRequest,
  isValidEmail,
  isValidIndianPhone,
  isValidPinCode,
};
