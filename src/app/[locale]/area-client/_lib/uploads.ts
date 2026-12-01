/** Upload rules shared by the browser (early feedback) and the server action (enforcement). */
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export const ALLOWED_UPLOADS: Record<string, string[]> = {
  'application/pdf': ['pdf'],
  'image/png': ['png'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/webp': ['webp'],
  'text/plain': ['txt'],
  'text/csv': ['csv'],
  'application/zip': ['zip'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['pptx'],
};

export const ACCEPT_ATTR = Object.values(ALLOWED_UPLOADS).flat().map((e) => `.${e}`).join(',');

export function extensionOf(name: string) {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i + 1).toLowerCase() : '';
}

export function isAllowedUpload(type: string, name: string) {
  const exts = ALLOWED_UPLOADS[type];
  return Boolean(exts && exts.includes(extensionOf(name)));
}

/** Storage-safe object name: ASCII, no path separators. */
export function safeObjectName(name: string) {
  const ext = extensionOf(name);
  const base = name
    .slice(0, name.length - (ext ? ext.length + 1 : 0))
    .normalize('NFKD')
    .replace(/[^\w.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 80);
  return `${base || 'document'}.${ext}`;
}

export const UPLOAD_KINDS = ['brief', 'asset', 'other'] as const;
