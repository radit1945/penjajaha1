/**
 * Normalizes an Instagram handle or URL into a clean clickable https://instagram.com/... URL.
 */
export function getInstagramUrl(input: string): string {
  const raw = input.trim();
  if (!raw) return '';

  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }

  const cleaned = raw
    .replace(/^@+/, '')
    .replace(/^(www\.)?instagram\.com\//i, '')
    .replace(/\/+$/, '')
    .trim();

  if (!cleaned) return '';
  return `https://instagram.com/${encodeURIComponent(cleaned)}`;
}

/**
 * Formats an Instagram handle cleanly with a single leading @ for display.
 */
export function formatInstagramHandle(input: string): string {
  const raw = input.trim();
  if (!raw) return '';

  const cleaned = raw
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/\/+$/, '')
    .trim();

  return cleaned ? `@${cleaned}` : '';
}
