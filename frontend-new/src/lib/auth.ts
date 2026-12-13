import type { MandiId } from '../types/advisor';

export type UserRole = 'farmer' | 'admin';

export interface UserSession {
  role: UserRole;
  mandi: MandiId;
  signedInAt: string;
  isDemo: true;
}

let inMemoryDemoSession: UserSession | null = null;

export function readAuthSession(): UserSession | null {
  return inMemoryDemoSession;
}

export function startDemoSession(input: {
  role: UserRole;
  mandi: MandiId;
}): UserSession {
  const session: UserSession = {
    role: input.role,
    mandi: input.mandi,
    signedInAt: new Date().toISOString(),
    isDemo: true,
  };
  inMemoryDemoSession = session;
  return session;
}

export function signOutUser(): void {
  inMemoryDemoSession = null;
}

export function isAdminSession(session: UserSession | null): boolean {
  return session?.role === 'admin';
}
