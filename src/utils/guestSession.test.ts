import test from 'node:test';
import assert from 'node:assert/strict';
import type { ScanReport } from '../types/scam';
import {
  clearGuestSession,
  GUEST_SCANS_STORAGE_KEY,
  loadGuestScans,
  loadGuestSessionActive,
  prependGuestScan,
  removeGuestScan,
  saveGuestScans,
  saveGuestSessionActive,
  type StorageLike,
} from './guestSession';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function makeReport(id: string): ScanReport {
  return {
    id,
    type: 'message',
    input: `Sample text ${id}`,
    context: 'general',
    verdict: 'Suspicious',
    riskScore: 65,
    scamCategory: 'Suspicious Link',
    summary: 'Suspicious wording found.',
    warningSigns: ['Urgent claim'],
    recommendedActions: ['Verify independently'],
    scamShieldAdvice: 'Do not click unknown links.',
    createdAt: '2026-12-04T10:00:00.000Z',
  };
}

test('guest session flag saves, loads, and clears cleanly', () => {
  const storage = createMemoryStorage();
  assert.equal(loadGuestSessionActive(storage), false);

  saveGuestSessionActive(true, storage);
  assert.equal(loadGuestSessionActive(storage), true);

  clearGuestSession(storage);
  assert.equal(loadGuestSessionActive(storage), false);
});

test('guest scans start empty and safely ignore corrupted JSON', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(loadGuestScans(storage), []);

  storage.setItem(GUEST_SCANS_STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(loadGuestScans(storage), []);
});

test('prependGuestScan, removeGuestScan, and saveGuestScans round-trip accurately', () => {
  const storage = createMemoryStorage();
  const r1 = makeReport('scan-1');
  const r2 = makeReport('scan-2');

  let list = prependGuestScan([], r1);
  list = prependGuestScan(list, r2);
  list = prependGuestScan(list, r1);
  assert.deepEqual(
    list.map((item) => item.id),
    ['scan-1', 'scan-2'],
  );

  saveGuestScans(list, storage);
  assert.equal(loadGuestScans(storage).length, 2);

  const afterRemove = removeGuestScan(loadGuestScans(storage), 'scan-1');
  assert.deepEqual(
    afterRemove.map((item) => item.id),
    ['scan-2'],
  );
});
