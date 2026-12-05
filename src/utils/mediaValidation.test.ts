import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleScamPdfString,
  formatFileSize,
  MAX_UPLOAD_BYTES,
  stripDataUrlPrefix,
  validateUploadFile,
} from './mediaValidation';

test('validateUploadFile validates PDF and image files accurately', () => {
  assert.equal(
    validateUploadFile({ name: 'offer.pdf', type: 'application/pdf', size: 1024 }, 'pdf').valid,
    true,
  );
  assert.equal(
    validateUploadFile({ name: 'photo.png', type: 'image/png', size: 2048 }, 'pdf').valid,
    false,
  );
  assert.equal(
    validateUploadFile({ name: 'shot.webp', type: 'image/webp', size: 2048 }, 'image').valid,
    true,
  );
  assert.equal(
    validateUploadFile({ name: 'huge.png', type: 'image/png', size: MAX_UPLOAD_BYTES + 1 }, 'image').valid,
    false,
  );
  assert.equal(
    validateUploadFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }, 'pdf').valid,
    false,
  );
});

test('stripDataUrlPrefix extracts MIME type and base64 body', () => {
  const res = stripDataUrlPrefix('data:image/png;base64,iVBORw0KGgo=');
  assert.equal(res.mimeType, 'image/png');
  assert.equal(res.base64Data, 'iVBORw0KGgo=');
});

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.00 MB');
});

test('buildSampleScamPdfString outputs valid PDF header and trailer', () => {
  const pdf = buildSampleScamPdfString();
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.ok(pdf.includes('URGENT BANK KYC'));
  assert.ok(pdf.trimEnd().endsWith('%%EOF'));
});
