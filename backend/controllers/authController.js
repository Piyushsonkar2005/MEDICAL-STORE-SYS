const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { isValidEmail, isValidIndianPhone } = require('../middleware/validate');
const { sendEmail } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, resetPasswordToken, emailVerificationToken, ...safe } = user;
  return safe;
}

exports.register = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, phone, and password are required.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!isValidIndianPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone: cleanPhone }],
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or mobile number already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(24).toString('hex');

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: cleanPhone,
      passwordHash,
      role: 'CUSTOMER',
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
    });

    const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${verificationToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Verify your MedCare Pharmacy account',
      html: `<p>Welcome to MedCare Pharmacy, ${user.name}.</p><p>Verify your email: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    const token = signToken(user);
    res.status(201).json({
      success: true,
      message: 'Account registered successfully. Verification email dispatched.',
      token,
      verificationTokenPreview: env.NODE_ENV === 'development' ? verificationToken : undefined,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: 'Your account is blocked. Contact store support.' });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const updated = await User.findByIdAndUpdate(
      user._id,
      { lastLoginAt: new Date().toISOString() },
      { new: true }
    );

    if (updated.role === 'ADMIN') {
      await logAudit({ req, actor: updated, action: 'ADMIN_LOGIN', entity: 'User', entityId: updated._id });
    }

    const token = signToken(updated);
    res.json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res) => {
  if (req.user?.role === 'ADMIN') {
    await logAudit({ req, actor: req.user, action: 'ADMIN_LOGOUT', entity: 'User', entityId: req.user._id });
  }
  res.json({ success: true, message: 'Logged out successfully.' });
};

exports.me = async (req, res) => {
  res.json({ success: true, user: sanitizeUser(req.user) });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const updates = {};
    if (name) updates.name = String(name).trim();
    if (phone) {
      if (!isValidIndianPhone(phone)) {
        return res.status(400).json({ success: false, message: 'Invalid 10-digit Indian mobile number.' });
      }
      updates.phone = String(phone).replace(/\D/g, '').slice(-10);
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ success: true, message: 'Profile updated.', user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password (min 6 chars) are required.',
      });
    }

    const user = await User.findById(req.user._id);
    const match = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!match) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await User.findByIdAndUpdate(user._id, { passwordHash });
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });
    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account matches this email, a password reset link has been sent.',
      });
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await User.findByIdAndUpdate(user._id, {
      resetPasswordToken: resetToken,
      resetPasswordExpires: expires,
    });

    const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;
    await sendEmail({
      to: user.email,
      subject: 'MedCare Password Reset Request',
      html: `<p>Click below to reset your password (valid 1 hour):</p><a href="${resetUrl}">${resetUrl}</a>`,
    });

    res.json({
      success: true,
      message: 'Password reset instructions sent to your email.',
      resetTokenPreview: env.NODE_ENV === 'development' ? resetToken : undefined,
    });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Valid reset token and new password (min 6 chars) are required.',
      });
    }

    const user = await User.findOne({ resetPasswordToken: String(token) });
    if (!user || !user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or has expired.' });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await User.findByIdAndUpdate(user._id, {
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    res.json({ success: true, message: 'Password reset successful. You may now log in.' });
  } catch (err) {
    next(err);
  }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const token = req.body.token || req.query.token;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification token is required.' });
    }
    const user = await User.findOne({ emailVerificationToken: String(token) });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification token.' });
    }
    await User.findByIdAndUpdate(user._id, {
      isEmailVerified: true,
      emailVerificationToken: null,
    });
    res.json({ success: true, message: 'Email verified successfully.' });
  } catch (err) {
    next(err);
  }
};
