const { createModel } = require('./modelFactory');

const User = createModel(
  'User',
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['ADMIN', 'CUSTOMER'], default: 'CUSTOMER' },
    isBlocked: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, default: null },
    resetPasswordToken: { type: String, default: null },
    resetPasswordExpires: { type: String, default: null },
    avatar: { type: String, default: '' },
    lastLoginAt: { type: String, default: null },
  },
  {
    timestamps: true,
  }
);

module.exports = User;
