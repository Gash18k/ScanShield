export type IdentifierType = 'email' | 'mobile';

export interface ParsedIdentifier {
  valid: boolean;
  type?: IdentifierType;
  normalized?: string;
  displayValue?: string;
  error?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_REGEX = /^\+?\d{10,15}$/;

export function parseAuthIdentifier(raw: string): ParsedIdentifier {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please enter your Gmail/email address or mobile number.',
    };
  }

  if (trimmed.includes('@')) {
    const normalized = trimmed.toLowerCase();
    if (normalized.length > 200 || !EMAIL_REGEX.test(normalized)) {
      return {
        valid: false,
        error: 'Please enter a valid email address (for example, name@gmail.com).',
      };
    }
    return {
      valid: true,
      type: 'email',
      normalized,
      displayValue: normalized,
    };
  }

  const compact = trimmed.replace(/[\s\-().]/g, '');
  if (!MOBILE_REGEX.test(compact)) {
    return {
      valid: false,
      error: 'Please enter a valid Gmail address or a 10 to 15 digit mobile number.',
    };
  }

  const digitsOnly = compact.startsWith('+') ? compact.slice(1) : compact;
  return {
    valid: true,
    type: 'mobile',
    normalized: `tel:${digitsOnly}`,
    displayValue: compact,
  };
}

export function validatePasswordInput(
  password: string,
  confirmPassword?: string,
): { valid: boolean; error?: string } {
  if (!password) {
    return { valid: false, error: 'Please enter your password.' };
  }
  if (password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return { valid: false, error: 'Passwords do not match. Please check and try again.' };
  }
  return { valid: true };
}

export function validateDisplayNameInput(rawName: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const cleaned = rawName.trim();
  if (!cleaned) {
    return { valid: false, error: 'Please enter your full name.' };
  }
  if (cleaned.length < 2) {
    return { valid: false, error: 'Full name must be at least 2 characters.' };
  }
  if (cleaned.length > 100) {
    return { valid: false, error: 'Full name must be 100 characters or fewer.' };
  }
  return { valid: true, normalized: cleaned };
}

export function deriveDefaultDisplayName(
  parsed: ParsedIdentifier,
  rawName?: string,
): string {
  const cleanedName = (rawName || '').trim().slice(0, 100);
  if (cleanedName) return cleanedName;

  if (parsed.type === 'email' && parsed.normalized) {
    return parsed.normalized.split('@')[0].slice(0, 60) || 'ScamShield User';
  }
  if (parsed.type === 'mobile' && parsed.displayValue) {
    const tail = parsed.displayValue.slice(-4);
    return `User ••${tail}`;
  }
  return 'ScamShield User';
}
