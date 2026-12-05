export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

export interface FileMeta {
  name: string;
  type: string;
  size: number;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateUploadFile(
  file: FileMeta,
  mode: 'pdf' | 'image',
): { valid: boolean; error?: string; normalizedMime: string } {
  const lowerName = (file.name || '').toLowerCase();
  const rawType = (file.type || '').toLowerCase();

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file is empty. Please choose a valid file.',
      normalizedMime: rawType,
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `File size exceeds the 8 MB limit (${formatFileSize(file.size)}). Please upload a smaller file.`,
      normalizedMime: rawType,
    };
  }

  if (mode === 'pdf') {
    const isPdf = rawType === 'application/pdf' || lowerName.endsWith('.pdf');
    if (!isPdf) {
      return {
        valid: false,
        error: 'Please select a PDF document (.pdf).',
        normalizedMime: rawType,
      };
    }
    return { valid: true, normalizedMime: 'application/pdf' };
  }

  // Image validation
  let normalizedMime = rawType;
  if (!normalizedMime) {
    if (lowerName.endsWith('.png')) normalizedMime = 'image/png';
    else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) normalizedMime = 'image/jpeg';
    else if (lowerName.endsWith('.webp')) normalizedMime = 'image/webp';
    else if (lowerName.endsWith('.gif')) normalizedMime = 'image/gif';
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
    return {
      valid: false,
      error: 'Please select a PNG, JPG, WebP, or GIF image screenshot.',
      normalizedMime,
    };
  }

  return { valid: true, normalizedMime };
}

export function stripDataUrlPrefix(dataUrl: string): {
  mimeType: string;
  base64Data: string;
} {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl.trim());
  if (!match) {
    return { mimeType: '', base64Data: dataUrl.trim() };
  }
  return {
    mimeType: match[1].toLowerCase(),
    base64Data: match[2],
  };
}

/**
 * Generates a valid, self-contained single-page PDF document containing a
 * realistic sample scam notice so users can test the PDF scanner in 1 click.
 */
export function buildSampleScamPdfString(): string {
  const escapePdfText = (s: string) =>
    s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

  const lines = [
    'URGENT BANK KYC & ACCOUNT VERIFICATION NOTICE',
    'Notice Ref: KYC/2026/99481 - Immediate Action Required',
    '',
    'Dear Customer,',
    'Your savings bank account has been flagged for incomplete KYC.',
    'If you do not verify your PAN, Aadhaar, and ATM PIN within 2 hours,',
    'your netbanking and UPI services will be permanently blocked today.',
    '',
    'Click here to complete verification immediately:',
    'http://hdfc-kyc-verify-now.xyz/login',
    '',
    'Do not ignore this automated security notice.',
  ];

  const textOps = lines
    .map((line, i) => {
      const y = 730 - i * 22;
      return `BT /F1 12 Tf 56 ${y} Td (${escapePdfText(line)}) Tj ET`;
    })
    .join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${textOps.length} >>\nstream\n${textOps}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return pdf;
}
