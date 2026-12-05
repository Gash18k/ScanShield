import type { ScanReport } from '../types/scam';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export const GUEST_SESSION_FLAG_KEY = 'scamshield_guest_active';
export const GUEST_SCANS_STORAGE_KEY = 'scamshield_guest_scans';
export const MAX_GUEST_SCANS = 50;

export function getBrowserSessionStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadGuestSessionActive(storage: StorageLike | null = getBrowserSessionStorage()): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(GUEST_SESSION_FLAG_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveGuestSessionActive(
  active: boolean,
  storage: StorageLike | null = getBrowserSessionStorage(),
): void {
  if (!storage) return;
  try {
    if (active) {
      storage.setItem(GUEST_SESSION_FLAG_KEY, 'true');
    } else {
      storage.removeItem(GUEST_SESSION_FLAG_KEY);
    }
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

function isValidGuestScan(item: unknown): item is ScanReport {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.input === 'string' &&
    typeof candidate.scamCategory === 'string' &&
    typeof candidate.summary === 'string' &&
    typeof candidate.riskScore === 'number' &&
    (candidate.type === 'message' ||
      candidate.type === 'url' ||
      candidate.type === 'pdf' ||
      candidate.type === 'image') &&
    (candidate.verdict === 'Safe' ||
      candidate.verdict === 'Suspicious' ||
      candidate.verdict === 'High Risk')
  );
}

export function loadGuestScans(storage: StorageLike | null = getBrowserSessionStorage()): ScanReport[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(GUEST_SCANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidGuestScan).slice(0, MAX_GUEST_SCANS);
  } catch {
    return [];
  }
}

export function saveGuestScans(
  scans: ScanReport[],
  storage: StorageLike | null = getBrowserSessionStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(
      GUEST_SCANS_STORAGE_KEY,
      JSON.stringify(scans.slice(0, MAX_GUEST_SCANS)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function prependGuestScan(scans: ScanReport[], report: ScanReport): ScanReport[] {
  const deduped = scans.filter((item) => item.id !== report.id);
  return [report, ...deduped].slice(0, MAX_GUEST_SCANS);
}

export function removeGuestScan(scans: ScanReport[], id: string): ScanReport[] {
  return scans.filter((item) => item.id !== id);
}

export function clearGuestSession(storage: StorageLike | null = getBrowserSessionStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(GUEST_SESSION_FLAG_KEY);
    storage.removeItem(GUEST_SCANS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
