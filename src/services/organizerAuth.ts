import { buildApiUrl } from './appUrl';
import { normalizePin, verifyDefaultOrganizerPin } from '../utils/organizerPin';

const STORAGE_ORGANIZER_SESSION = 'peladapro_organizer_session_v1';

interface StoredOrganizerSession {
  unlocked: boolean;
  pin: string;
  unlockedAt: number;
}

/**
 * Reads the persisted organizer PIN from localStorage if unlocked.
 */
export function getSavedOrganizerPin(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_ORGANIZER_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredOrganizerSession>;
    if (!parsed?.unlocked) return null;
    const cleanPin = normalizePin(parsed.pin);
    return cleanPin || null;
  } catch {
    return null;
  }
}

/**
 * Returns whether the current device has an unlocked organizer session.
 */
export function isOrganizerUnlocked(): boolean {
  return Boolean(getSavedOrganizerPin());
}

/**
 * Persists the organizer PIN session in localStorage.
 */
export function saveOrganizerSession(pin: string): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredOrganizerSession = {
      unlocked: true,
      pin: normalizePin(pin),
      unlockedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_ORGANIZER_SESSION, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

/**
 * Clears the persisted organizer session, returning the device to player viewer mode.
 */
export function lockOrganizerSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_ORGANIZER_SESSION);
  } catch {
    // ignore storage errors
  }
}

/**
 * Returns HTTP headers with the saved organizer PIN when authenticated.
 */
export function getOrganizerAuthHeaders(): Record<string, string> {
  const pin = getSavedOrganizerPin();
  return pin ? { 'X-Organizer-Pin': pin } : {};
}

/**
 * Verifies the organizer PIN against `/api/organizer-auth` with offline hash fallback
 * when the network or endpoint is unavailable.
 */
export async function verifyAndUnlockOrganizer(
  pin: string
): Promise<{ ok: boolean; error?: string; offlineFallback?: boolean }> {
  const cleanPin = normalizePin(pin);
  if (!cleanPin) {
    return { ok: false, error: 'Digite o PIN de organizador.' };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;

  try {
    const res = await fetch(buildApiUrl('/api/organizer-auth'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: cleanPin }),
      signal: controller?.signal,
    });

    if (res.status === 401) {
      let errMsg = 'PIN incorreto. Acesso restrito aos organizadores.';
      try {
        const errData = (await res.json()) as { error?: string };
        if (errData?.error) errMsg = errData.error;
      } catch {
        // ignore JSON error
      }
      return { ok: false, error: errMsg };
    }

    if (res.ok) {
      const data = (await res.json()) as { pinVerified?: boolean; error?: string };
      if (data?.pinVerified === true) {
        saveOrganizerSession(cleanPin);
        return { ok: true };
      }
      if (data?.pinVerified === false) {
        return {
          ok: false,
          error: data.error || 'PIN incorreto. Acesso restrito aos organizadores.',
        };
      }
    }

    // Endpoint missing (404) or server error (>= 500): allow offline/local hash fallback
    if (res.status === 404 || res.status >= 500) {
      if (verifyDefaultOrganizerPin(cleanPin)) {
        saveOrganizerSession(cleanPin);
        return { ok: true, offlineFallback: true };
      }
      return { ok: false, error: 'PIN incorreto. Acesso restrito aos organizadores.' };
    }

    return { ok: false, error: 'PIN incorreto. Acesso restrito aos organizadores.' };
  } catch {
    if (verifyDefaultOrganizerPin(cleanPin)) {
      saveOrganizerSession(cleanPin);
      return { ok: true, offlineFallback: true };
    }
    return { ok: false, error: 'PIN incorreto. Acesso restrito aos organizadores.' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
