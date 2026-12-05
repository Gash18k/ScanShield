import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { ScanReport } from '../types/scam';
import {
  parseAuthIdentifier,
  validateDisplayNameInput,
  validatePasswordInput,
  type IdentifierType,
} from '../utils/authValidation';
import { sanitizeScanPayload } from '../utils/scamHeuristics';

export interface StoredAuthUser {
  uid: string;
  normalizedIdentifier: string;
  displayIdentifier: string;
  identifierType: IdentifierType;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicAuthUser {
  uid: string;
  displayName: string;
  identifier: string;
  identifierType: IdentifierType;
}

interface AuthStoreData {
  users: StoredAuthUser[];
  scansByUserId: Record<string, ScanReport[]>;
}

interface TokenPayload {
  uid: string;
  displayName: string;
  identifier: string;
  identifierType: IdentifierType;
  exp: number;
}

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_STORE_PATH = path.resolve(process.cwd(), 'data', 'scamshield-auth.json');

const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const envSecret = process.env.AUTH_SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : RUNTIME_FALLBACK_SECRET;
}

export function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSessionToken(
  user: PublicAuthUser,
  nowMs: number = Date.now(),
): string {
  const payload: TokenPayload = {
    uid: user.uid,
    displayName: user.displayName,
    identifier: user.identifier,
    identifierType: user.identifierType,
    exp: nowMs + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(
  token: string,
  nowMs: number = Date.now(),
): PublicAuthUser | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as TokenPayload;
    if (
      !decoded ||
      typeof decoded.uid !== 'string' ||
      typeof decoded.displayName !== 'string' ||
      typeof decoded.identifier !== 'string' ||
      (decoded.identifierType !== 'email' && decoded.identifierType !== 'mobile') ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= nowMs
    ) {
      return null;
    }
    return {
      uid: decoded.uid,
      displayName: decoded.displayName,
      identifier: decoded.identifier,
      identifierType: decoded.identifierType,
    };
  } catch {
    return null;
  }
}

export function createAuthStore(storeFilePath: string = DEFAULT_STORE_PATH) {
  function readStore(): AuthStoreData {
    try {
      if (!fs.existsSync(storeFilePath)) {
        return { users: [], scansByUserId: {} };
      }
      const raw = fs.readFileSync(storeFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AuthStoreData>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        scansByUserId:
          parsed.scansByUserId && typeof parsed.scansByUserId === 'object'
            ? parsed.scansByUserId
            : {},
      };
    } catch {
      return { users: [], scansByUserId: {} };
    }
  }

  function writeStore(data: AuthStoreData): void {
    const dir = path.dirname(storeFilePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${storeFilePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(tmpPath, storeFilePath);
  }

  function toPublicUser(u: StoredAuthUser): PublicAuthUser {
    return {
      uid: u.uid,
      displayName: u.displayName,
      identifier: u.displayIdentifier,
      identifierType: u.identifierType,
    };
  }

  return {
    registerUser(params: {
      identifier: string;
      password: string;
      displayName?: string;
    }):
      | { ok: true; token: string; user: PublicAuthUser }
      | { ok: false; status: number; error: string } {
      const nameCheck = validateDisplayNameInput(params.displayName || '');
      if (!nameCheck.valid || !nameCheck.normalized) {
        return { ok: false, status: 400, error: nameCheck.error || 'Please enter your full name.' };
      }

      const parsedId = parseAuthIdentifier(params.identifier);
      if (!parsedId.valid || !parsedId.normalized || !parsedId.type || !parsedId.displayValue) {
        return { ok: false, status: 400, error: parsedId.error || 'Invalid Gmail or mobile number.' };
      }

      const pwdCheck = validatePasswordInput(params.password);
      if (!pwdCheck.valid) {
        return { ok: false, status: 400, error: pwdCheck.error || 'Invalid password.' };
      }

      const store = readStore();
      const exists = store.users.some(
        (u) => u.normalizedIdentifier === parsedId.normalized,
      );
      if (exists) {
        return {
          ok: false,
          status: 409,
          error: 'An account with this Gmail or mobile number already exists. Please sign in instead.',
        };
      }

      const uid = `usr_${crypto.randomBytes(12).toString('hex')}`;
      const displayName = nameCheck.normalized;
      const { salt, hash } = hashPassword(params.password);

      const newUser: StoredAuthUser = {
        uid,
        normalizedIdentifier: parsedId.normalized,
        displayIdentifier: parsedId.displayValue,
        identifierType: parsedId.type,
        displayName,
        passwordSalt: salt,
        passwordHash: hash,
        createdAt: new Date().toISOString(),
      };

      store.users.push(newUser);
      store.scansByUserId[uid] = [];
      writeStore(store);

      const publicUser = toPublicUser(newUser);
      return {
        ok: true,
        token: createSessionToken(publicUser),
        user: publicUser,
      };
    },

    loginUser(params: {
      identifier: string;
      password: string;
    }):
      | { ok: true; token: string; user: PublicAuthUser }
      | { ok: false; status: number; error: string } {
      const parsedId = parseAuthIdentifier(params.identifier);
      if (!parsedId.valid || !parsedId.normalized) {
        return { ok: false, status: 400, error: parsedId.error || 'Invalid Gmail or mobile number.' };
      }

      if (!params.password) {
        return { ok: false, status: 400, error: 'Please enter your password.' };
      }

      const store = readStore();
      const found = store.users.find(
        (u) => u.normalizedIdentifier === parsedId.normalized,
      );

      if (!found || !verifyPassword(params.password, found.passwordSalt, found.passwordHash)) {
        return {
          ok: false,
          status: 401,
          error: 'Incorrect Gmail/mobile number or password.',
        };
      }

      const publicUser = toPublicUser(found);
      return {
        ok: true,
        token: createSessionToken(publicUser),
        user: publicUser,
      };
    },

    listScans(uid: string): ScanReport[] {
      const store = readStore();
      const list = store.scansByUserId[uid];
      return Array.isArray(list) ? list.slice(0, 50) : [];
    },

    saveScan(uid: string, report: ScanReport): ScanReport {
      const store = readStore();
      const sanitized = sanitizeScanPayload(report, uid);
      const saved: ScanReport = {
        id: sanitized.id,
        type: sanitized.type,
        input: sanitized.input,
        context: sanitized.context as ScanReport['context'],
        verdict: sanitized.verdict,
        riskScore: sanitized.riskScore,
        scamCategory: sanitized.scamCategory,
        summary: sanitized.summary,
        warningSigns: sanitized.warningSigns,
        recommendedActions: sanitized.recommendedActions,
        scamShieldAdvice: sanitized.scamShieldAdvice,
        detectedUrls: report.detectedUrls,
        urlInspection: report.urlInspection,
        createdAt: report.createdAt || new Date().toISOString(),
      };
      const existing = Array.isArray(store.scansByUserId[uid])
        ? store.scansByUserId[uid].filter((s) => s.id !== saved.id)
        : [];
      store.scansByUserId[uid] = [saved, ...existing].slice(0, 50);
      writeStore(store);
      return saved;
    },

    deleteScan(uid: string, scanId: string): void {
      const store = readStore();
      const existing = store.scansByUserId[uid];
      if (!Array.isArray(existing)) return;
      store.scansByUserId[uid] = existing.filter((s) => s.id !== scanId);
      writeStore(store);
    },

    clearScans(uid: string): void {
      const store = readStore();
      store.scansByUserId[uid] = [];
      writeStore(store);
    },
  };
}
