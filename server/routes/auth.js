import crypto from 'node:crypto';
import express from 'express';
import User from '../models/User.js';
import AdminAccount, {
  PERMANENT_ADMIN_EMAIL,
  ensureDefaultAdmin,
} from '../models/AdminAccount.js';
import LoginSession from '../models/LoginSession.js';
import { isDBConnected } from '../config/db.js';
import {
  TOKEN_TTL_SECONDS,
  clearAdminSessionCookie,
  clearSessionCookie,
  hashPassword,
  setAdminSessionCookie,
  setSessionCookie,
  signAuthToken,
  verifyPassword,
} from '../utils/authCrypto.js';
import {
  fallbackAdminAccount,
  fallbackAdminSessions,
  fallbackSessions,
  fallbackUsers,
  requireAuth,
} from '../middleware/authMiddleware.js';
import { sendOtpEmail } from '../utils/mailer.js';

const router = express.Router();
const fallbackOtpStore = new Map();
const fallbackAdminOtpStore = new Map();
const signupOtpStore = new Map();

function isAdminEmail(email) {
  return String(email || '').trim().toLowerCase() === PERMANENT_ADMIN_EMAIL;
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function createUserSession(req, res, userObj, provider) {
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + TOKEN_TTL_SECONDS * 1000);
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 240);
  const ipAddress = String(req.ip || req.socket?.remoteAddress || '').slice(0, 80);

  if (isDBConnected()) {
    await LoginSession.create({
      sessionId,
      userId: userObj.id,
      email: userObj.email,
      provider,
      active: true,
      userAgent,
      ipAddress,
      loggedInAt: new Date(),
      expiresAt,
    });
  } else {
    fallbackSessions.set(sessionId, {
      sessionId,
      userId: userObj.id,
      email: userObj.email,
      provider,
      active: true,
      loggedInAt: new Date().toISOString(),
      expiresAt: expiresAt.getTime(),
    });
  }

  const token = signAuthToken({
    sub: userObj.id,
    sid: sessionId,
    email: userObj.email,
    provider,
    scope: 'user',
  });
  setSessionCookie(res, token);
  return sessionId;
}

async function createAdminSession(req, res, adminObj) {
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + TOKEN_TTL_SECONDS * 1000);
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 240);
  const ipAddress = String(req.ip || req.socket?.remoteAddress || '').slice(0, 80);

  if (isDBConnected()) {
    await LoginSession.create({
      sessionId,
      userId: adminObj.id,
      email: adminObj.email,
      provider: 'admin-local',
      active: true,
      userAgent,
      ipAddress,
      loggedInAt: new Date(),
      expiresAt,
    });
  } else {
    fallbackAdminSessions.set(sessionId, {
      sessionId,
      userId: adminObj.id,
      email: adminObj.email,
      provider: 'admin-local',
      active: true,
      loggedInAt: new Date().toISOString(),
      expiresAt: expiresAt.getTime(),
    });
  }

  const token = signAuthToken({
    sub: adminObj.id,
    sid: sessionId,
    email: adminObj.email,
    provider: 'admin-local',
    scope: 'admin',
  });
  setAdminSessionCookie(res, token);
  return sessionId;
}

async function verifyGooglePayload({ credential, accessToken }) {
  const expectedClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  if (!expectedClientId) {
    throw new Error('Google Client ID is not configured on the server.');
  }

  if (credential) {
    const tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!tokenInfoRes.ok) {
      throw new Error('Invalid Google ID token.');
    }
    const payload = await tokenInfoRes.json();
    if (payload.aud !== expectedClientId) {
      throw new Error('Google token audience mismatch.');
    }
    if (payload.email_verified !== 'true' && payload.email_verified !== true) {
      throw new Error('Google account email is not verified.');
    }
    return {
      googleId: String(payload.sub),
      email: String(payload.email || '').trim().toLowerCase(),
      name: String(payload.name || payload.email?.split('@')[0] || 'VELOR Member').trim(),
      avatar: String(payload.picture || ''),
    };
  }

  if (accessToken) {
    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!userInfoRes.ok) {
      throw new Error('Invalid Google access token.');
    }
    const payload = await userInfoRes.json();
    if (!payload.email || payload.email_verified === false) {
      throw new Error('Verified Google email is required.');
    }
    return {
      googleId: String(payload.sub),
      email: String(payload.email).trim().toLowerCase(),
      name: String(payload.name || payload.email.split('@')[0] || 'VELOR Member').trim(),
      avatar: String(payload.picture || ''),
    };
  }

  throw new Error('Missing Google credential.');
}

// GET /api/auth/config
router.get('/config', (_req, res) => {
  const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const isProd = process.env.NODE_ENV === 'production';
  res.json({
    googleEnabled: Boolean(googleClientId),
    googleClientId,
    devGoogleFallback: !googleClientId && !isProd,
    dbConnected: isDBConnected(),
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  res.json({
    authenticated: Boolean(req.user),
    user: req.user || null,
    dbConnected: isDBConnected(),
  });
});

// POST /api/auth/register/send-otp
router.post('/register/send-otp', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();

    if (name.length < 2) {
      return res.status(400).json({ message: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (!isDBConnected()) {
      const existing = fallbackUsers.get(email);
      if (existing && existing.passwordHash) {
        return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
      }
    } else {
      const existing = await User.findOne({ email });
      if (existing && existing.passwordHash) {
        return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
      }
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    signupOtpStore.set(email, {
      name,
      email,
      otpHash: hashOtp(otp),
      expiresAt: Date.now() + 10 * 60 * 1000,
      verified: false,
    });

    await sendOtpEmail({ to: email, otp, portal: 'user', purpose: 'signup' });
    return res.json({ message: `Verification OTP sent to ${email}.` });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Unable to send verification OTP.' });
  }
});

// POST /api/auth/register/verify-otp
router.post('/register/verify-otp', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    if (!isValidEmail(email) || otp.length !== 6) {
      return res.status(400).json({ message: 'Please enter a valid email and 6-digit OTP.' });
    }

    const entry = signupOtpStore.get(email);
    if (!entry || entry.otpHash !== hashOtp(otp) || entry.expiresAt < Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    entry.verified = true;
    signupOtpStore.set(email, entry);
    return res.json({ valid: true, message: 'Email OTP verified.' });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to verify OTP.', error: err.message });
  }
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    const password = String(req.body?.password || '');
    const address = String(req.body?.address || '').trim().slice(0, 300);

    if (name.length < 2) {
      return res.status(400).json({ message: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const otpEntry = signupOtpStore.get(email);
    if (
      !otpEntry ||
      !otpEntry.verified ||
      otpEntry.otpHash !== hashOtp(otp) ||
      otpEntry.expiresAt < Date.now()
    ) {
      return res.status(400).json({ message: 'Please verify your email OTP before setting a password.' });
    }
    signupOtpStore.delete(email);

    const passwordHash = hashPassword(password);

    if (!isDBConnected()) {
      const existing = fallbackUsers.get(email);
      if (existing && existing.passwordHash) {
        return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
      }
      const userRecord = {
        id: existing?.id || crypto.randomUUID(),
        name,
        email,
        passwordHash,
        authProvider: existing ? 'both' : 'local',
        googleId: existing?.googleId || '',
        avatar: existing?.avatar || '',
        address: address || existing?.address || '',        lastLoginAt: new Date().toISOString(),
        createdAt: existing?.createdAt || new Date().toISOString(),
      };
      fallbackUsers.set(email, userRecord);
      const safeUser = {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        authProvider: userRecord.authProvider,
        avatar: userRecord.avatar,
        address: userRecord.address,        lastLoginAt: userRecord.lastLoginAt,
        createdAt: userRecord.createdAt,
      };
      await createUserSession(req, res, safeUser, 'local');
      return res.status(201).json({
        source: 'fallback',
        user: safeUser,
        message: `Welcome to VELOR, ${safeUser.name}.`,
      });
    }

    let user = await User.findOne({ email });
    if (user && user.passwordHash) {
      return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
    }

    if (user) {
      user.name = user.name || name;
      user.passwordHash = passwordHash;
      user.authProvider = 'both';
      if (address) user.address = address;
      user.lastLoginAt = new Date();
      await user.save();
    } else {
      user = await User.create({
        name,
        email,
        passwordHash,
        address,
        authProvider: 'local',
        lastLoginAt: new Date(),
      });
    }

    const safeUser = user.toSafeJSON();
    await createUserSession(req, res, safeUser, 'local');

    return res.status(201).json({
      source: 'mongodb',
      user: safeUser,
      message: `Welcome to VELOR, ${safeUser.name}.`,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to create account.', error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const address = String(req.body?.address || '').trim().slice(0, 300);

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ message: 'Please enter both email and password.' });
    }

    if (!isDBConnected()) {
      const fbUser = fallbackUsers.get(email);
      if (!fbUser || !verifyPassword(password, fbUser.passwordHash)) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }
      if (address) fbUser.address = address;
      fbUser.lastLoginAt = new Date().toISOString();
      const safeUser = {
        id: fbUser.id,
        name: fbUser.name,
        email: fbUser.email,
        authProvider: fbUser.authProvider,
        avatar: fbUser.avatar,
        address: fbUser.address || '',        lastLoginAt: fbUser.lastLoginAt,
        createdAt: fbUser.createdAt,
      };
      await createUserSession(req, res, safeUser, 'local');
      return res.json({
        source: 'fallback',
        user: safeUser,
        message: `Welcome back, ${safeUser.name}.`,
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.passwordHash) {
      return res.status(401).json({
        message: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (address) user.address = address;
    user.lastLoginAt = new Date();
    await user.save();

    const safeUser = user.toSafeJSON();
    await createUserSession(req, res, safeUser, 'local');

    return res.json({
      source: 'mongodb',
      user: safeUser,
      message: `Welcome back, ${safeUser.name}.`,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Sign in failed.', error: err.message });
  }
});

// POST /api/auth/google
router.post('/google', async (req, res) => {
  try {
    const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    const isProd = process.env.NODE_ENV === 'production';
    const { credential, accessToken, devGoogleProfile } = req.body || {};

    let profile;
    if (googleClientId) {
      profile = await verifyGooglePayload({ credential, accessToken });
    } else if (!isProd && devGoogleProfile) {
      const email = String(devGoogleProfile.email || '').trim().toLowerCase();
      const name = String(devGoogleProfile.name || email.split('@')[0] || 'Google Member').trim();
      if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'Please enter a valid Google email address.' });
      }
      profile = {
        googleId: `dev-google-${crypto.createHash('sha256').update(email).digest('hex').slice(0, 16)}`,
        email,
        name,
        avatar: '',
      };
    } else {
      return res.status(503).json({
        message: 'Google Sign-In is not configured on this server (missing GOOGLE_CLIENT_ID).',
      });
    }

    if (!isDBConnected()) {
      const existing = fallbackUsers.get(profile.email);
      const userRecord = {
        id: existing?.id || crypto.randomUUID(),
        name: profile.name || existing?.name || 'VELOR Member',
        email: profile.email,
        passwordHash: existing?.passwordHash || '',
        authProvider: existing?.passwordHash ? 'both' : 'google',
        googleId: profile.googleId,
        avatar: profile.avatar || existing?.avatar || '',        lastLoginAt: new Date().toISOString(),
        createdAt: existing?.createdAt || new Date().toISOString(),
      };
      fallbackUsers.set(profile.email, userRecord);
      const safeUser = {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        authProvider: userRecord.authProvider,
        avatar: userRecord.avatar,        lastLoginAt: userRecord.lastLoginAt,
        createdAt: userRecord.createdAt,
      };
      await createUserSession(req, res, safeUser, 'google');
      return res.json({
        source: 'fallback',
        user: safeUser,
        message: `Signed in with Google as ${safeUser.name}.`,
      });
    }

    let user = await User.findOne({ email: profile.email });
    if (user) {
      user.googleId = profile.googleId;
      if (profile.avatar) user.avatar = profile.avatar;
      if (!user.name && profile.name) user.name = profile.name;
      user.authProvider = user.passwordHash ? 'both' : 'google';
      user.lastLoginAt = new Date();
      await user.save();
    } else {
      user = await User.create({
        name: profile.name,
        email: profile.email,
        googleId: profile.googleId,
        avatar: profile.avatar,
        role: 'user',
        authProvider: 'google',
        lastLoginAt: new Date(),
      });
    }

    const safeUser = user.toSafeJSON();
    await createUserSession(req, res, safeUser, 'google');

    return res.json({
      source: 'mongodb',
      user: safeUser,
      message: `Signed in with Google as ${safeUser.name}.`,
    });
  } catch (err) {
    return res.status(401).json({ message: err.message || 'Google authentication failed.' });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  try {
    if (req.sessionId) {
      if (isDBConnected()) {
        await LoginSession.updateOne(
          { sessionId: req.sessionId },
          { $set: { active: false, loggedOutAt: new Date() } }
        );
      } else {
        const fbSession = fallbackSessions.get(req.sessionId);
        if (fbSession) {
          fbSession.active = false;
          fbSession.loggedOutAt = new Date().toISOString();
        }
      }
    }
    clearSessionCookie(res);
    return res.json({ ok: true, message: 'Signed out successfully.' });
  } catch (err) {
    clearSessionCookie(res);
    return res.status(500).json({ message: 'Logout failed.', error: err.message });
  }
});

// GET /api/auth/sessions
router.get('/sessions', requireAuth, async (req, res) => {
  try {
    if (!isDBConnected()) {
      const list = Array.from(fallbackSessions.values())
        .filter((s) => s.email === req.user.email)
        .slice(-10)
        .reverse();
      return res.json({ source: 'fallback', sessions: list });
    }
    const sessions = await LoginSession.find({ userId: req.user.id })
      .sort({ loggedInAt: -1 })
      .limit(10)
      .select('-_id sessionId provider active loggedInAt loggedOutAt expiresAt')
      .lean();
    return res.json({ source: 'mongodb', sessions });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load sessions.', error: err.message });
  }
});

// PUT /api/auth/address
router.put('/address', requireAuth, async (req, res) => {
  try {
    const address = String(req.body?.address || '').trim().slice(0, 300);
    if (!address) {
      return res.status(400).json({ message: 'Please enter a valid delivery address.' });
    }

    if (!isDBConnected()) {
      const fbUser = fallbackUsers.get(req.user.email);
      if (!fbUser) {
        return res.status(404).json({ message: 'User account not found.' });
      }
      const list = Array.isArray(fbUser.addresses) ? [...fbUser.addresses] : (fbUser.address ? [fbUser.address] : []);
      if (list.length === 0) list.push(address);
      else list[0] = address;
      fbUser.addresses = list;
      fbUser.address = list[0];
      return res.json({
        source: 'fallback',
        user: {
          id: fbUser.id,
          name: fbUser.name,
          email: fbUser.email,
          authProvider: fbUser.authProvider,
          avatar: fbUser.avatar,
          address: fbUser.address,
          addresses: fbUser.addresses,          lastLoginAt: fbUser.lastLoginAt,
          createdAt: fbUser.createdAt,
        },
        message: 'Delivery address saved.',
      });
    }

    const existingUser = await User.findById(req.user.id);
    if (!existingUser) {
      return res.status(404).json({ message: 'User account not found.' });
    }
    const list = Array.isArray(existingUser.addresses) && existingUser.addresses.length > 0
      ? [...existingUser.addresses]
      : (existingUser.address ? [existingUser.address] : []);
    if (list.length === 0) list.push(address);
    else list[0] = address;
    existingUser.addresses = list;
    existingUser.address = list[0];
    await existingUser.save();

    return res.json({
      source: 'mongodb',
      user: existingUser.toSafeJSON(),
      message: 'Delivery address saved.',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to save address.', error: err.message });
  }
});

// POST /api/auth/addresses (add another address)
router.post('/addresses', requireAuth, async (req, res) => {
  try {
    const address = String(req.body?.address || '').trim().slice(0, 300);
    if (!address) {
      return res.status(400).json({ message: 'Please enter a valid delivery address.' });
    }

    if (!isDBConnected()) {
      const fbUser = fallbackUsers.get(req.user.email);
      if (!fbUser) return res.status(404).json({ message: 'User account not found.' });
      const list = Array.isArray(fbUser.addresses) ? [...fbUser.addresses] : (fbUser.address ? [fbUser.address] : []);
      if (!list.includes(address)) list.push(address);
      fbUser.addresses = list;
      fbUser.address = list[0] || '';
      return res.json({
        source: 'fallback',
        user: {
          id: fbUser.id,
          name: fbUser.name,
          email: fbUser.email,
          authProvider: fbUser.authProvider,
          avatar: fbUser.avatar,
          address: fbUser.address,
          addresses: fbUser.addresses,          lastLoginAt: fbUser.lastLoginAt,
          createdAt: fbUser.createdAt,
        },
        message: 'Address added.',
      });
    }

    const existingUser = await User.findById(req.user.id);
    if (!existingUser) return res.status(404).json({ message: 'User account not found.' });
    const list = Array.isArray(existingUser.addresses) && existingUser.addresses.length > 0
      ? [...existingUser.addresses]
      : (existingUser.address ? [existingUser.address] : []);
    if (!list.includes(address)) list.push(address);
    existingUser.addresses = list;
    existingUser.address = list[0] || '';
    await existingUser.save();

    return res.json({
      source: 'mongodb',
      user: existingUser.toSafeJSON(),
      message: 'Address added.',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to add address.', error: err.message });
  }
});

// PUT /api/auth/addresses/:index (edit specific address)
router.put('/addresses/:index', requireAuth, async (req, res) => {
  try {
    const idx = Number(req.params.index);
    const address = String(req.body?.address || '').trim().slice(0, 300);
    if (!Number.isInteger(idx) || idx < 0 || !address) {
      return res.status(400).json({ message: 'Invalid address update request.' });
    }

    if (!isDBConnected()) {
      const fbUser = fallbackUsers.get(req.user.email);
      if (!fbUser) return res.status(404).json({ message: 'User account not found.' });
      const list = Array.isArray(fbUser.addresses) ? [...fbUser.addresses] : (fbUser.address ? [fbUser.address] : []);
      if (idx >= list.length) list.push(address);
      else list[idx] = address;
      fbUser.addresses = list;
      fbUser.address = list[0] || '';
      return res.json({
        source: 'fallback',
        user: {
          id: fbUser.id,
          name: fbUser.name,
          email: fbUser.email,
          authProvider: fbUser.authProvider,
          avatar: fbUser.avatar,
          address: fbUser.address,
          addresses: fbUser.addresses,          lastLoginAt: fbUser.lastLoginAt,
          createdAt: fbUser.createdAt,
        },
        message: 'Address updated.',
      });
    }

    const existingUser = await User.findById(req.user.id);
    if (!existingUser) return res.status(404).json({ message: 'User account not found.' });
    const list = Array.isArray(existingUser.addresses) && existingUser.addresses.length > 0
      ? [...existingUser.addresses]
      : (existingUser.address ? [existingUser.address] : []);
    if (idx >= list.length) list.push(address);
    else list[idx] = address;
    existingUser.addresses = list;
    existingUser.address = list[0] || '';
    await existingUser.save();

    return res.json({
      source: 'mongodb',
      user: existingUser.toSafeJSON(),
      message: 'Address updated.',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update address.', error: err.message });
  }
});

// POST /api/auth/forgot-password (sends 6-digit OTP via Nodemailer)
router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const portal = req.body?.portal === 'admin' ? 'admin' : 'user';

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (portal === 'admin') {
      if (!isAdminEmail(email)) {
        return res.status(403).json({ message: 'This email does not have Admin access.' });
      }
      if (!isDBConnected()) {
        fallbackAdminOtpStore.set(email, { otpHash, expiresAt: expiresAt.getTime() });
        await sendOtpEmail({ to: email, otp, portal: 'admin' });
        return res.json({ message: `Verification OTP sent to ${email}.` });
      }
      await ensureDefaultAdmin();
      const admin = await AdminAccount.findOne({ email });
      if (!admin) {
        return res.status(404).json({ message: 'Admin account not found.' });
      }
      admin.resetOtpHash = otpHash;
      admin.resetOtpExpiresAt = expiresAt;
      await admin.save();
      await sendOtpEmail({ to: email, otp, portal: 'admin' });
      return res.json({ message: `Verification OTP sent to ${email}.` });
    }

    if (!isDBConnected()) {
      const fbUser = fallbackUsers.get(email);
      if (!fbUser) {
        return res.status(404).json({ message: 'No account found with this email address.' });
      }
      fallbackOtpStore.set(email, { otpHash, expiresAt: expiresAt.getTime() });
      await sendOtpEmail({ to: email, otp, portal: 'user' });
      return res.json({ message: `Verification OTP sent to ${email}.` });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No account found with this email address.' });
    }

    user.resetOtpHash = otpHash;
    user.resetOtpExpiresAt = expiresAt;
    await user.save();

    await sendOtpEmail({ to: email, otp, portal: 'user' });
    return res.json({ message: `Verification OTP sent to ${email}.` });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Unable to send OTP email.' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    const portal = req.body?.portal === 'admin' ? 'admin' : 'user';
    if (!isValidEmail(email) || otp.length !== 6) {
      return res.status(400).json({ message: 'Please enter a valid email and 6-digit OTP.' });
    }

    const expectedHash = hashOtp(otp);

    if (portal === 'admin') {
      if (!isAdminEmail(email)) {
        return res.status(403).json({ message: 'This email does not have Admin access.' });
      }
      if (!isDBConnected()) {
        const entry = fallbackAdminOtpStore.get(email);
        if (!entry || entry.otpHash !== expectedHash || entry.expiresAt < Date.now()) {
          return res.status(400).json({ message: 'Invalid or expired OTP.' });
        }
        return res.json({ valid: true, message: 'OTP verified.' });
      }
      const admin = await AdminAccount.findOne({ email });
      if (
        !admin ||
        !admin.resetOtpHash ||
        admin.resetOtpHash !== expectedHash ||
        !admin.resetOtpExpiresAt ||
        admin.resetOtpExpiresAt.getTime() < Date.now()
      ) {
        return res.status(400).json({ message: 'Invalid or expired OTP.' });
      }
      return res.json({ valid: true, message: 'OTP verified.' });
    }

    if (!isDBConnected()) {
      const entry = fallbackOtpStore.get(email);
      if (!entry || entry.otpHash !== expectedHash || entry.expiresAt < Date.now()) {
        return res.status(400).json({ message: 'Invalid or expired OTP.' });
      }
      return res.json({ valid: true, message: 'OTP verified.' });
    }

    const user = await User.findOne({ email });
    if (
      !user ||
      !user.resetOtpHash ||
      user.resetOtpHash !== expectedHash ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt.getTime() < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    return res.json({ valid: true, message: 'OTP verified.' });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to verify OTP.', error: err.message });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    const portal = req.body?.portal === 'admin' ? 'admin' : 'user';

    if (!isValidEmail(email) || otp.length !== 6) {
      return res.status(400).json({ message: 'Please provide your email and 6-digit OTP.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const expectedHash = hashOtp(otp);

    if (portal === 'admin') {
      if (!isAdminEmail(email)) {
        return res.status(403).json({ message: 'This email does not have Admin access.' });
      }
      if (!isDBConnected()) {
        const entry = fallbackAdminOtpStore.get(email);
        if (!entry || entry.otpHash !== expectedHash || entry.expiresAt < Date.now()) {
          return res.status(400).json({ message: 'Invalid or expired OTP.' });
        }
        fallbackAdminAccount.passwordHash = hashPassword(newPassword);
        fallbackAdminOtpStore.delete(email);
        return res.json({ message: 'Admin password updated permanently. You can now sign in.' });
      }
      const admin = await AdminAccount.findOne({ email });
      if (
        !admin ||
        !admin.resetOtpHash ||
        admin.resetOtpHash !== expectedHash ||
        !admin.resetOtpExpiresAt ||
        admin.resetOtpExpiresAt.getTime() < Date.now()
      ) {
        return res.status(400).json({ message: 'Invalid or expired OTP.' });
      }
      admin.passwordHash = hashPassword(newPassword);
      admin.resetOtpHash = '';
      admin.resetOtpExpiresAt = null;
      await admin.save();
      return res.json({ message: 'Admin password updated permanently. You can now sign in.' });
    }

    if (!isDBConnected()) {
      const entry = fallbackOtpStore.get(email);
      const fbUser = fallbackUsers.get(email);
      if (!fbUser || !entry || entry.otpHash !== expectedHash || entry.expiresAt < Date.now()) {
        return res.status(400).json({ message: 'Invalid or expired OTP.' });
      }
      fbUser.passwordHash = hashPassword(newPassword);
      fbUser.authProvider = fbUser.googleId ? 'both' : 'local';
      fallbackOtpStore.delete(email);
      return res.json({ message: 'Password updated successfully. You can now sign in.' });
    }

    const user = await User.findOne({ email });
    if (
      !user ||
      !user.resetOtpHash ||
      user.resetOtpHash !== expectedHash ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt.getTime() < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    user.passwordHash = hashPassword(newPassword);
    user.authProvider = user.googleId ? 'both' : 'local';
    user.resetOtpHash = '';
    user.resetOtpExpiresAt = null;
    await user.save();

    return res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to reset password.', error: err.message });
  }
});

// GET /api/auth/admin/me
router.get('/admin/me', (req, res) => {
  res.json({
    authenticated: Boolean(req.adminUser),
    user: req.adminUser || null,
    dbConnected: isDBConnected(),
  });
});

// POST /api/auth/admin/login
router.post('/admin/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ message: 'Please enter your admin email and password.' });
    }
    if (!isAdminEmail(email)) {
      return res.status(403).json({ message: 'This email does not have Admin access.' });
    }

    if (!isDBConnected()) {
      if (!verifyPassword(password, fallbackAdminAccount.passwordHash)) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }
      fallbackAdminAccount.lastLoginAt = new Date().toISOString();
      const safeAdmin = {
        id: fallbackAdminAccount.id,
        name: fallbackAdminAccount.name,
        email: fallbackAdminAccount.email,
        role: 'admin',
        lastLoginAt: fallbackAdminAccount.lastLoginAt,
        createdAt: fallbackAdminAccount.createdAt,
      };
      await createAdminSession(req, res, safeAdmin);
      return res.json({ source: 'fallback', user: safeAdmin, message: `Welcome Admin, ${safeAdmin.name}.` });
    }

    await ensureDefaultAdmin();
    const admin = await AdminAccount.findOne({ email });
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const safeAdmin = admin.toSafeJSON();
    await createAdminSession(req, res, safeAdmin);
    return res.json({ source: 'mongodb', user: safeAdmin, message: `Welcome Admin, ${safeAdmin.name}.` });
  } catch (err) {
    return res.status(500).json({ message: 'Admin sign in failed.', error: err.message });
  }
});

// POST /api/auth/admin/logout
router.post('/admin/logout', async (req, res) => {
  try {
    if (req.adminSessionId) {
      if (isDBConnected()) {
        await LoginSession.updateOne(
          { sessionId: req.adminSessionId },
          { $set: { active: false, loggedOutAt: new Date() } }
        );
      } else {
        const fbSession = fallbackAdminSessions.get(req.adminSessionId);
        if (fbSession) {
          fbSession.active = false;
          fbSession.loggedOutAt = new Date().toISOString();
        }
      }
    }
    clearAdminSessionCookie(res);
    return res.json({ ok: true, message: 'Admin signed out successfully.' });
  } catch (err) {
    clearAdminSessionCookie(res);
    return res.status(500).json({ message: 'Admin logout failed.', error: err.message });
  }
});

export default router;
