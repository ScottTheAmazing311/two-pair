'use client';

// Client-side session management using localStorage
export interface PlayerSession {
  playerId: string;
  playerToken: string;
  groupId: string;
  displayName: string;
  isHost: boolean;
}

const SESSION_KEY = 'tp_session';

export function getSession(): PlayerSession | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setSession(session: PlayerSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

// Support multiple sessions (one per group)
export function getGroupSession(groupId: string): PlayerSession | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(`tp_session_${groupId}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setGroupSession(session: PlayerSession): void {
  localStorage.setItem(`tp_session_${session.groupId}`, JSON.stringify(session));
  // Also set as current session
  setSession(session);
}
