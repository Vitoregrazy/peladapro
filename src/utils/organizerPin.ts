const PIN_SALT = 'peladapro:org:v1:';
const DEFAULT_ORGANIZER_PIN_HASH = '5cc9917eb1597c41';

/**
 * Normalizes a candidate organizer PIN string.
 */
export function normalizePin(pin: unknown): string {
  return typeof pin === 'string' ? pin.trim() : '';
}

/**
 * Computes a deterministic dual-lane 64-bit FNV/Murmur-mixed hex digest
 * for the organizer PIN without embedding the raw PIN in client bundles.
 */
export function hashOrganizerPin(pin: string): string {
  const input = `${PIN_SALT}${normalizePin(pin)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${hex1}${hex2}`;
}

/**
 * Verifies a candidate PIN against the built-in default organizer PIN hash.
 */
export function verifyDefaultOrganizerPin(pin: unknown): boolean {
  const clean = normalizePin(pin);
  return Boolean(clean) && hashOrganizerPin(clean) === DEFAULT_ORGANIZER_PIN_HASH;
}

/**
 * Validates a candidate PIN on the server using ORGANIZER_PIN when set,
 * or falling back to the default organizer PIN hash.
 */
export function isValidServerOrganizerPin(candidate: unknown, envPin?: string): boolean {
  const clean = normalizePin(candidate);
  if (!clean) return false;
  const configured = normalizePin(envPin);
  if (configured) {
    return clean === configured;
  }
  return verifyDefaultOrganizerPin(clean);
}

/**
 * Extracts an organizer PIN from HTTP headers (`X-Organizer-Pin` or `Authorization: Bearer`)
 * or from `req.body.organizerPin`.
 */
export function extractOrganizerPinFromRequest(req: {
  headers?: Record<string, unknown>;
  body?: Record<string, unknown>;
}): string {
  const headers = req.headers || {};

  let rawPinHeader: unknown = headers['x-organizer-pin'] ?? headers['X-Organizer-Pin'];
  if (rawPinHeader === undefined) {
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === 'x-organizer-pin') {
        rawPinHeader = value;
        break;
      }
    }
  }

  if (Array.isArray(rawPinHeader)) {
    rawPinHeader = rawPinHeader[0];
  }
  const headerPin = normalizePin(rawPinHeader);
  if (headerPin) return headerPin;

  let authHeader: unknown = headers.authorization ?? headers.Authorization;
  if (authHeader === undefined) {
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === 'authorization') {
        authHeader = value;
        break;
      }
    }
  }
  if (Array.isArray(authHeader)) {
    authHeader = authHeader[0];
  }
  if (typeof authHeader === 'string' && /^bearer\s+/i.test(authHeader)) {
    const bearerPin = normalizePin(authHeader.replace(/^bearer\s+/i, ''));
    if (bearerPin) return bearerPin;
  }

  return normalizePin(req.body?.organizerPin);
}
