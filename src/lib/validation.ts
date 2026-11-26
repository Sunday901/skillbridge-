import { BLUEPRINT_LIMITS, BLUEPRINT_PATTERNS } from '../types';

export function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

export function isValidYear4(value: string): boolean {
  return BLUEPRINT_PATTERNS.YEAR_4.test(value.trim());
}

export function isValidIsoDate(value: string): boolean {
  return BLUEPRINT_PATTERNS.ISO_DATE.test(value.trim());
}

export function isValidIdLast4(value: string): boolean {
  return (
    value.length <= BLUEPRINT_LIMITS.ID_LAST4_MAX &&
    BLUEPRINT_PATTERNS.ID_LAST4.test(value)
  );
}

export function isValidBirthYear(value: string): boolean {
  return (
    value.length <= BLUEPRINT_LIMITS.BIRTH_YEAR_MAX &&
    BLUEPRINT_PATTERNS.BIRTH_YEAR.test(value)
  );
}

export async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface PreparedDocumentPayload {
  documentName: string;
  documentType: string;
  documentSizeBytes: number;
  documentSha256: string;
  documentDataUrl: string;
  previewNote: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

async function compressImageToDataUrl(file: File, maxLen: number): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  if (rawUrl.length <= maxLen) {
    return rawUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 1100;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('');
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      let quality = 0.72;
      let compressed = canvas.toDataURL('image/jpeg', quality);
      while (compressed.length > maxLen && quality > 0.25) {
        quality -= 0.15;
        compressed = canvas.toDataURL('image/jpeg', quality);
      }
      resolve(compressed.length <= maxLen ? compressed : '');
    };
    img.onerror = () => resolve('');
    img.src = rawUrl;
  });
}

export async function prepareCertificateFile(
  file: File
): Promise<PreparedDocumentPayload> {
  const mime = file.type || 'application/octet-stream';
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error('UNSUPPORTED_FILE_TYPE');
  }
  if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
    throw new Error('FILE_TOO_LARGE');
  }

  const sha256 = await computeFileSha256(file);
  let dataUrl = '';
  let previewNote = '';

  if (mime.startsWith('image/')) {
    dataUrl = await compressImageToDataUrl(
      file,
      BLUEPRINT_LIMITS.DOC_DATA_URL_MAX
    );
    if (!dataUrl) {
      previewNote = 'Image exceeded inline preview cap; cryptographic SHA-256 hash stored.';
    }
  } else if (mime === 'application/pdf') {
    const rawPdf = await readFileAsDataUrl(file);
    if (rawPdf.length <= BLUEPRINT_LIMITS.DOC_DATA_URL_MAX) {
      dataUrl = rawPdf;
    } else {
      previewNote =
        'PDF file exceeds inline preview limit (250 KB); file metadata and SHA-256 verification hash stored securely.';
    }
  }

  return {
    documentName: clampString(file.name, BLUEPRINT_LIMITS.DOC_NAME_MAX),
    documentType: clampString(mime, BLUEPRINT_LIMITS.DOC_TYPE_MAX),
    documentSizeBytes: Math.round(file.size),
    documentSha256: sha256,
    documentDataUrl: dataUrl,
    previewNote,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateDisplay(
  ts?: { toDate?: () => Date } | string | null
): string {
  if (!ts) return '—';
  if (typeof ts === 'string') return ts;
  if (typeof ts.toDate === 'function') {
    return ts.toDate().toISOString().slice(0, 10);
  }
  return '—';
}
