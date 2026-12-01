/** Browser-side user prefs — no password account; just Idealista alert email. */

export type FlipUserPrefs = {
  email: string;
  name?: string;
  savedAt: string;
};

const KEY = "ff-italia-user";

export function loadUserPrefs(): FlipUserPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FlipUserPrefs;
    if (!parsed?.email || typeof parsed.email !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveUserPrefs(input: {
  email: string;
  name?: string;
}): FlipUserPrefs {
  const prefs: FlipUserPrefs = {
    email: input.email.trim().toLowerCase(),
    name: input.name?.trim() || undefined,
    savedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(KEY, JSON.stringify(prefs));
  return prefs;
}

export function clearUserPrefs(): void {
  window.localStorage.removeItem(KEY);
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}
