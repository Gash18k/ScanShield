import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { ScanReport } from '../types/scam';
import {
  createAuthStore,
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from './authStore';

function makeTempStorePath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scamshield-auth-test-'));
  return path.join(dir, 'auth-store.json');
}

function makeSampleScan(id: string): ScanReport {
  return {
    id,
    type: 'message',
    input: 'Test message',
    context: 'general',
    verdict: 'Suspicious',
    riskScore: 60,
    scamCategory: 'Test Scam',
    summary: 'Looks suspicious.',
    warningSigns: ['Urgency'],
    recommendedActions: ['Verify'],
    scamShieldAdvice: 'Verify first.',
    createdAt: '2026-12-04T12:00:00.000Z',
  };
}

test('hashPassword and verifyPassword validate matching and non-matching passwords', () => {
  const { salt, hash } = hashPassword('MySecurePass123');
  assert.equal(verifyPassword('MySecurePass123', salt, hash), true);
  assert.equal(verifyPassword('WrongPass', salt, hash), false);
});

test('createSessionToken and verifySessionToken reject tampered and expired tokens', () => {
  const now = 1_700_000_000_000;
  const token = createSessionToken(
    {
      uid: 'usr_123',
      displayName: 'Test User',
      identifier: 'test@gmail.com',
      identifierType: 'email',
    },
    now,
  );

  const verified = verifySessionToken(token, now + 1000);
  assert.equal(verified?.uid, 'usr_123');

  const expired = verifySessionToken(token, now + 8 * 24 * 60 * 60 * 1000);
  assert.equal(expired, null);

  const tampered = `${token.slice(0, -4)}xxxx`;
  assert.equal(verifySessionToken(tampered, now + 1000), null);
});

test('authStore registers, logs in, rejects duplicates, and isolates scans per user', () => {
  const storePath = makeTempStorePath();
  const store = createAuthStore(storePath);

  const reg1 = store.registerUser({
    identifier: 'Alice@Gmail.com',
    password: 'password123',
    displayName: 'Alice',
  });
  assert.equal(reg1.ok, true);
  if (!reg1.ok) return;

  const missingName = store.registerUser({
    identifier: 'noname@gmail.com',
    password: 'password123',
    displayName: '   ',
  });
  assert.equal(missingName.ok, false);
  if (!missingName.ok) assert.equal(missingName.status, 400);

  const dup = store.registerUser({
    identifier: 'alice@gmail.com',
    password: 'password123',
    displayName: 'Alice',
  });
  assert.equal(dup.ok, false);
  if (!dup.ok) assert.equal(dup.status, 409);

  const reg2 = store.registerUser({
    identifier: '9876543210',
    password: 'password456',
    displayName: 'Bob Kumar',
  });
  assert.equal(reg2.ok, true);
  if (!reg2.ok) return;

  const loginOk = store.loginUser({
    identifier: '98765 43210',
    password: 'password456',
  });
  assert.equal(loginOk.ok, true);

  const loginBad = store.loginUser({
    identifier: '9876543210',
    password: 'wrong-password',
  });
  assert.equal(loginBad.ok, false);
  if (!loginBad.ok) assert.equal(loginBad.status, 401);

  store.saveScan(reg1.user.uid, makeSampleScan('scan-a'));
  assert.equal(store.listScans(reg1.user.uid).length, 1);
  assert.equal(store.listScans(reg2.user.uid).length, 0);

  store.deleteScan(reg2.user.uid, 'scan-a');
  assert.equal(store.listScans(reg1.user.uid).length, 1);

  fs.rmSync(path.dirname(storePath), { recursive: true, force: true });
});
