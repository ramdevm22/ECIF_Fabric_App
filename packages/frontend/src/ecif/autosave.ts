import type { RequestDraft } from './types';

/**
 * Local backup of a request being edited, kept in this browser (localStorage).
 * It works even when the form is incomplete, which the database cannot store.
 */
const key = (userId: string, id?: string) => `ecif.backup.${userId}.${id ?? 'new'}`;

export interface Backup {
  at: number;
  draft: RequestDraft;
}

export function writeBackup(userId: string, draft: RequestDraft): void {
  try {
    localStorage.setItem(key(userId, draft.id), JSON.stringify({ at: Date.now(), draft } satisfies Backup));
  } catch {
    // storage can be blocked or full; the app still works
  }
}

export function readBackup(userId: string, id?: string): Backup | null {
  try {
    const raw = localStorage.getItem(key(userId, id));
    return raw ? (JSON.parse(raw) as Backup) : null;
  } catch {
    return null;
  }
}

export function clearBackup(userId: string, id?: string): void {
  try {
    localStorage.removeItem(key(userId, id));
  } catch {
    // ignore
  }
}

/**
 * After a save, copies the new database ids (request, milestones, role lines) into the draft
 * the user is editing now, matching by the local key. The user's newer typing is kept.
 */
export function mergeIds(current: RequestDraft, saved: RequestDraft): RequestDraft {
  const byKey = new Map(saved.milestones.map((m) => [m.key, m]));
  return {
    ...current,
    id: saved.id,
    milestones: current.milestones.map((m) => {
      const s = byKey.get(m.key);
      if (!s) return m;
      const roles = new Map(s.roles.map((r) => [r.key, r]));
      return { ...m, id: s.id, roles: m.roles.map((r) => ({ ...r, id: roles.get(r.key)?.id ?? r.id })) };
    }),
  };
}