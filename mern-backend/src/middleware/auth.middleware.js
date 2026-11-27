import jwt from 'jsonwebtoken';
import { q } from '../config/db.js';

function extractToken(req) {
  const rawAuthHeader = req.header('Authorization');

  if (rawAuthHeader !== undefined) {
    const trimmedHeader = rawAuthHeader.trim();
    if (!trimmedHeader) {
      return { token: null, reason: 'Token missing (empty Authorization header)' };
    }

    const match = trimmedHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return {
        token: null,
        reason: 'Token malformed (Authorization header must use "Bearer <token>" format)',
      };
    }

    const cleaned = match[1].trim().replace(/^"(.*)"$/, '$1');
    if (!cleaned || cleaned === 'null' || cleaned === 'undefined') {
      return {
        token: null,
        reason: `Token missing (received placeholder value "${cleaned || 'empty'}")`,
      };
    }

    return { token: cleaned, reason: null };
  }

  const queryToken = typeof req.query?.token === 'string' ? req.query.token.trim() : '';
  if (queryToken && queryToken !== 'null' && queryToken !== 'undefined') {
    return { token: queryToken, reason: null };
  }

  return { token: null, reason: 'Token missing (no Authorization header or query token)' };
}

function classifyJwtError(err) {
  if (err.name === 'TokenExpiredError') {
    const expiredAt = err.expiredAt ? err.expiredAt.toISOString() : 'unknown';
    return {
      logReason: `JWT expired at ${expiredAt}`,
      clientMessage: 'Token expired. Please log in again.',
    };
  }

  if (err.name === 'NotBeforeError') {
    const notBefore = err.date ? err.date.toISOString() : 'unknown';
    return {
      logReason: `JWT not active before ${notBefore}`,
      clientMessage: 'Token is not active yet.',
    };
  }

  if (err.name === 'JsonWebTokenError') {
    if (err.message === 'invalid signature') {
      return {
        logReason: 'JWT signature invalid (token signed with a different JWT_SECRET)',
        clientMessage: 'Invalid token signature. Please log in again.',
      };
    }
    if (err.message === 'jwt malformed') {
      return {
        logReason: 'Token malformed (not a valid 3-part JWT)',
        clientMessage: 'Token malformed. Please log in again.',
      };
    }
    return {
      logReason: `JWT verification error (${err.message})`,
      clientMessage: `Invalid token: ${err.message}`,
    };
  }

  return {
    logReason: `Unexpected JWT error (${err.name || 'Error'}: ${err.message})`,
    clientMessage: 'Invalid or expired token',
  };
}

export async function requireAuth(req, res, next) {
  const { token, reason } = extractToken(req);

  if (!token) {
    console.warn(`[AUTH FAIL] ${req.method} ${req.originalUrl} -> ${reason}`);
    return res.status(401).json({ message: reason });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error(`[AUTH ERROR] ${req.method} ${req.originalUrl} -> JWT_SECRET is not configured`);
    return res.status(500).json({ message: 'Server authentication configuration error' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch (err) {
    const { logReason, clientMessage } = classifyJwtError(err);
    console.warn(`[AUTH FAIL] ${req.method} ${req.originalUrl} -> ${logReason}`);
    return res.status(401).json({ message: clientMessage });
  }

  if (!decoded || decoded.sub === undefined || decoded.sub === null) {
    console.warn(`[AUTH FAIL] ${req.method} ${req.originalUrl} -> Token missing "sub" claim`);
    return res.status(401).json({ message: 'Invalid token payload' });
  }

  try {
    const rows = await q(
      `SELECT u.id, u.full_name, u.email, u.lab_id, u.status, r.name AS role
         FROM users u
         JOIN roles r ON r.id = u.role_id
        WHERE u.id = ?`,
      [decoded.sub]
    );
    const user = rows[0];

    if (!user || user.status !== 'active') {
      console.warn(
        `[AUTH FAIL] ${req.method} ${req.originalUrl} -> User ${decoded.sub} ${!user ? 'not found' : `inactive (status=${user.status})`
        }`
      );
      return res.status(401).json({ message: 'Invalid or inactive account' });
    }

    const perms = await q(
      `SELECT p.code
         FROM role_permissions rp
         JOIN permissions p ON p.id = rp.permission_id
         JOIN roles r ON r.id = rp.role_id
        WHERE r.name = ?`,
      [user.role]
    );

    req.user = {
      id: user.id,
      name: user.full_name,
      email: user.email,
      role: user.role,
      labId: user.lab_id ?? null,
      permissions: perms.map((p) => p.code),
    };
    return next();
  } catch (dbErr) {
    console.error(
      `[AUTH DB ERROR] ${req.method} ${req.originalUrl} -> ${dbErr.code || ''} ${dbErr.message}`
    );
    return res.status(500).json({ message: 'Authentication check failed due to a server error' });
  }
}

export function requirePermission(...codes) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (req.user.role === 'Admin') {
      return next();
    }
    const allowed = codes.some((code) => req.user.permissions.includes(code));
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: insufficient permissions' });
    }
    return next();
  };
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `Forbidden: requires ${roles.join(' or ')} role` });
    }
    return next();
  };
}
