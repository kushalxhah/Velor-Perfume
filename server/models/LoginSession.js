import mongoose from 'mongoose';

const loginSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    provider: {
      type: String,
      enum: ['local', 'google', 'admin-local'],
      default: 'local',
    },
    active: { type: Boolean, default: true, index: true },
    userAgent: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
    loggedInAt: { type: Date, default: Date.now },
    loggedOutAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

const LoginSession = mongoose.model('LoginSession', loginSessionSchema);
export default LoginSession;
