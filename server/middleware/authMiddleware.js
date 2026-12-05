import User from '../models/User.js';
import AdminAccount, {
  DEFAULT_ADMIN_PASSWORD,
  PERMANENT_ADMIN_EMAIL,
} from '../models/AdminAccount.js';
import LoginSession from '../models/LoginSession.js';
import { isDBConnected } from '../config/db.js';
import {
  ADMIN_SESSION_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  hashPassword,
  parseCookies,
  verifyAuthToken,
} from '../utils/authCrypto.js';

// In-memory fallback stores used ONLY when MongoDB is unavailable
export const fallbackUsers = new Map();
export const fallbackSessions = new Map();
export const fallbackAdminAccount = {
  id: 'velor-permanent-admin',
  name: 'VELOR Admin',
  email: PERMANENT_ADMIN_EMAIL,
  passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
  role: 'admin',
  lastLoginAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
};
export const fallbackAdminSessions = new Map();

export async function attachAuthUser(req, _res, next) {
  req.user = null;
  req.sessionId = null;
  req.adminUser = null;
  req.adminSessionId = null;

  const cookies = parseCookies(req);
  const authHeader = req.headers?.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  // 1. Storefront Customer Session (strictly isolated to velor_session)
  const userToken = cookies[SESSION_COOKIE_NAME] || bearerToken;
  if (userToken) {
    const decoded = verifyAuthToken(userToken);
    if (decoded && decoded.sub && decoded.sid && decoded.scope !== 'admin') {
      try {
        if (isDBConnected()) {
          const session = await LoginSession.findOne({
            sessionId: decoded.sid,
            active: true,
          }).lean();
          if (session && new Date(session.expiresAt) >= new Date()) {
            const user = await User.findById(decoded.sub);
            if (user) {
              req.user = user.toSafeJSON();
              req.sessionId = decoded.sid;
            }
          }
        } else {
          const fbSession = fallbackSessions.get(decoded.sid);
          if (fbSession && fbSession.active && fbSession.expiresAt >= Date.now()) {
            const fbUser = fallbackUsers.get(fbSession.email);
            if (fbUser) {
              req.user = {
                id: fbUser.id,
                name: fbUser.name,
                email: fbUser.email,
                authProvider: fbUser.authProvider,
                avatar: fbUser.avatar,
                address: fbUser.address || '',
                addresses: Array.isArray(fbUser.addresses) ? fbUser.addresses : [],
                lastLoginAt: fbUser.lastLoginAt,
                createdAt: fbUser.createdAt,
              };
              req.sessionId = decoded.sid;
            }
          }
        }
      } catch {
        // Ignore invalid customer session
      }
    }
  }

  // 2. Admin Portal Session (strictly isolated to velor_admin_session & AdminAccount)
  const adminToken = cookies[ADMIN_SESSION_COOKIE_NAME];
  if (adminToken) {
    const decodedAdmin = verifyAuthToken(adminToken);
    if (decodedAdmin && decodedAdmin.sub && decodedAdmin.sid && decodedAdmin.scope === 'admin') {
      try {
        if (isDBConnected()) {
          const session = await LoginSession.findOne({
            sessionId: decodedAdmin.sid,
            active: true,
          }).lean();
          if (session && new Date(session.expiresAt) >= new Date()) {
            const admin = await AdminAccount.findById(decodedAdmin.sub);
            if (admin && admin.email === PERMANENT_ADMIN_EMAIL) {
              req.adminUser = admin.toSafeJSON();
              req.adminSessionId = decodedAdmin.sid;
            }
          }
        } else {
          const fbSession = fallbackAdminSessions.get(decodedAdmin.sid);
          if (fbSession && fbSession.active && fbSession.expiresAt >= Date.now()) {
            req.adminUser = {
              id: fallbackAdminAccount.id,
              name: fallbackAdminAccount.name,
              email: fallbackAdminAccount.email,
              role: 'admin',
              lastLoginAt: fallbackAdminAccount.lastLoginAt,
              createdAt: fallbackAdminAccount.createdAt,
            };
            req.adminSessionId = decodedAdmin.sid;
          }
        }
      } catch {
        // Ignore invalid admin session
      }
    }
  }

  return next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Please sign in to continue.' });
  }
  return next();
}

export function requireAdminAuth(req, res, next) {
  if (!req.adminUser || req.adminUser.role !== 'admin') {
    return res.status(401).json({ message: 'Admin authentication required.' });
  }
  return next();
}
