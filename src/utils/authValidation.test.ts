import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveDefaultDisplayName,
  parseAuthIdentifier,
  validateDisplayNameInput,
  validatePasswordInput,
} from './authValidation';

test('validateDisplayNameInput enforces non-empty and minimum length', () => {
  assert.equal(validateDisplayNameInput('').valid, false);
  assert.equal(validateDisplayNameInput('A').valid, false);
  const ok = validateDisplayNameInput('  Priya Nair  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, 'Priya Nair');
});

test('parseAuthIdentifier validates and normalizes Gmail/email addresses', () => {
  const res = parseAuthIdentifier('  Ganesh.User@Gmail.com ');
  assert.equal(res.valid, true);
  assert.equal(res.type, 'email');
  assert.equal(res.normalized, 'ganesh.user@gmail.com');

  const bad = parseAuthIdentifier('bad-email@');
  assert.equal(bad.valid, false);
});

test('parseAuthIdentifier validates and normalizes mobile numbers', () => {
  const res = parseAuthIdentifier('98765 43210');
  assert.equal(res.valid, true);
  assert.equal(res.type, 'mobile');
  assert.equal(res.normalized, 'tel:9876543210');

  const intl = parseAuthIdentifier('+91 (987) 654-3210');
  assert.equal(intl.valid, true);
  assert.equal(intl.normalized, 'tel:919876543210');

  const tooShort = parseAuthIdentifier('12345');
  assert.equal(tooShort.valid, false);
});

test('validatePasswordInput enforces length and confirmation match', () => {
  assert.equal(validatePasswordInput('').valid, false);
  assert.equal(validatePasswordInput('12345').valid, false);
  assert.equal(validatePasswordInput('secret1').valid, true);
  assert.equal(validatePasswordInput('secret1', 'secret2').valid, false);
  assert.equal(validatePasswordInput('secret1', 'secret1').valid, true);
});

test('deriveDefaultDisplayName prefers explicit name or derives clean fallback', () => {
  const emailParsed = parseAuthIdentifier('alex@gmail.com');
  assert.equal(deriveDefaultDisplayName(emailParsed, 'Alex Rao'), 'Alex Rao');
  assert.equal(deriveDefaultDisplayName(emailParsed, ''), 'alex');

  const mobileParsed = parseAuthIdentifier('9876543210');
  assert.equal(deriveDefaultDisplayName(mobileParsed), 'User ••3210');
});
