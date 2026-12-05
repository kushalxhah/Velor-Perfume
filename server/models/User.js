import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: '' },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
    },
    googleId: { type: String, default: '', index: true },
    avatar: { type: String, default: '' },
    address: { type: String, default: '', trim: true, maxlength: 300 },
    addresses: { type: [String], default: [] },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    resetOtpHash: { type: String, default: '' },
    resetOtpExpiresAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    role: this.role || 'user',
    authProvider: this.authProvider,
    avatar: this.avatar,
    address: this.address || (this.addresses && this.addresses[0]) || '',
    addresses:
      Array.isArray(this.addresses) && this.addresses.length > 0
        ? this.addresses
        : this.address
          ? [this.address]
          : [],
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

const User = mongoose.model('User', userSchema);
export default User;
