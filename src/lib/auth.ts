import type { MandiId } from '../types/advisor';

export type UserRole = 'admin' | 'farmer';

export interface UserSession {
  id: string;
  name: string;
  phone: string;
  mandi: MandiId;
  role: UserRole;
  createdAt: string;
}

interface StoredUser extends UserSession {
  passwordHash: string;
}

const USERS_KEY = 'fd:v1:auth_users';
const SESSION_KEY = 'fd:v1:auth_session';

export const ADMIN_PHONE = '9999999999';
export const ADMIN_DEFAULT_PASSWORD =
  import.meta.env.VITE_ADMIN_PASSWORD || 'FasalAdmin@2026';

export function isAdminSession(
  session: UserSession | null | undefined,
): boolean {
  return session?.role === 'admin';
}

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/[\s+()-]/g, '');
  const trimmed = digits.startsWith('91') && digits.length === 12
    ? digits.slice(2)
    : digits;
  return /^[6-9]\d{9}$/.test(trimmed) ? trimmed : null;
}

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`fd-salt:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < password.length; i++) {
    hash ^= password.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function readUsers(): StoredUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota issues
  }
}

function toPublicSession(user: StoredUser): UserSession {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    mandi: user.mandi,
    role: user.role === 'admin' ? 'admin' : 'farmer',
    createdAt: user.createdAt,
  };
}

export function readAuthSession(): UserSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserSession>;
    if (
      typeof parsed?.id === 'string' &&
      typeof parsed?.name === 'string' &&
      typeof parsed?.phone === 'string'
    ) {
      return {
        id: parsed.id,
        name: parsed.name,
        phone: parsed.phone,
        mandi: parsed.mandi === 'Udala' ? 'Udala' : 'Hindol',
        role: parsed.role === 'admin' ? 'admin' : 'farmer',
        createdAt: parsed.createdAt ?? '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveAuthSession(session: UserSession | null): void {
  try {
    if (session) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage issues
  }
}

export type AuthErrorCode =
  | 'nameRequired'
  | 'phoneInvalid'
  | 'passwordShort'
  | 'passwordMismatch'
  | 'phoneExists'
  | 'invalidCredentials';

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  constructor(code: AuthErrorCode) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
  }
}

export async function signUpUser(input: {
  name: string;
  phone: string;
  mandi: MandiId;
  password: string;
  confirmPassword: string;
}): Promise<UserSession> {
  const name = input.name.trim();
  if (name.length < 2) {
    throw new AuthError('nameRequired');
  }
  const normalizedPhone = normalizeIndianPhone(input.phone);
  if (!normalizedPhone) {
    throw new AuthError('phoneInvalid');
  }
  if (input.password.length < 6) {
    throw new AuthError('passwordShort');
  }
  if (input.password !== input.confirmPassword) {
    throw new AuthError('passwordMismatch');
  }

  const users = readUsers();
  if (normalizedPhone === ADMIN_PHONE || users.some((u) => u.phone === normalizedPhone)) {
    throw new AuthError('phoneExists');
  }

  const passwordHash = await hashPassword(input.password);
  const user: StoredUser = {
    id: `user_${Date.now()}`,
    name,
    phone: normalizedPhone,
    mandi: input.mandi,
    role: 'farmer',
    createdAt: new Date().toISOString(),
    passwordHash,
  };
  writeUsers([...users, user]);
  const session = toPublicSession(user);
  saveAuthSession(session);
  return session;
}

export async function signInUser(input: {
  phone: string;
  password: string;
  requireAdmin?: boolean;
}): Promise<UserSession> {
  const normalizedPhone = normalizeIndianPhone(input.phone);
  if (!normalizedPhone || input.password.length === 0) {
    throw new AuthError('invalidCredentials');
  }

  if (normalizedPhone === ADMIN_PHONE) {
    if (input.password !== ADMIN_DEFAULT_PASSWORD) {
      throw new AuthError('invalidCredentials');
    }
    const adminSession: UserSession = {
      id: 'admin_root',
      name: 'Admin',
      phone: ADMIN_PHONE,
      mandi: 'Hindol',
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    saveAuthSession(adminSession);
    return adminSession;
  }

  if (input.requireAdmin) {
    throw new AuthError('invalidCredentials');
  }

  const users = readUsers();
  const passwordHash = await hashPassword(input.password);
  const found = users.find(
    (u) => u.phone === normalizedPhone && u.passwordHash === passwordHash,
  );
  if (!found) {
    throw new AuthError('invalidCredentials');
  }

  const session = toPublicSession(found);
  saveAuthSession(session);
  return session;
}

export function signOutUser(): void {
  saveAuthSession(null);
}
