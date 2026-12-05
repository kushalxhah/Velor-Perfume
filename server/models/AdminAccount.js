import mongoose from 'mongoose';
import { hashPassword } from '../utils/authCrypto.js';

export const PERMANENT_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'kushalkshah1606@gmail.com'
)
  .trim()
  .toLowerCase();

const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD || 'Kkshah@1606';

const adminAccountSchema = new mongoose.Schema(
  {
    name: { type: String, default: 'VELOR Admin', trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    resetOtpHash: { type: String, default: '' },
    resetOtpExpiresAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

adminAccountSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name || 'VELOR Admin',
    email: this.email,
    role: 'admin',
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

const AdminAccount =
  mongoose.models.AdminAccount || mongoose.model('AdminAccount', adminAccountSchema);

/**
 * Ensures the single permanent admin account exists without overwriting
 * a password that the admin later changed via Forgot Password OTP.
 */
export async function ensureDefaultAdmin() {
  await AdminAccount.deleteMany({ email: { $ne: PERMANENT_ADMIN_EMAIL } });
  const existing = await AdminAccount.findOne({ email: PERMANENT_ADMIN_EMAIL });
  if (!existing) {
    await AdminAccount.create({
      name: 'VELOR Admin',
      email: PERMANENT_ADMIN_EMAIL,
      passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
    });
    console.log(`[VELOR Admin] Initialized permanent admin account (${PERMANENT_ADMIN_EMAIL}).`);
  }
}

export { DEFAULT_ADMIN_PASSWORD };
export default AdminAccount;
