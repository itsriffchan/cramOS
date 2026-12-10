export function httpsUrl(value: string): string | null {
  try {
    if (/[\u0000-\u0020\u007f]/.test(value)) return null;
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

export function isSafeMediaPath(value: string): boolean {
  try {
    const decoded = decodeURIComponent(value);
    return decoded.startsWith('/content/media/') && !/%(?:2f|5c)/i.test(value) && !/[\\%?#\u0000-\u001f]/.test(decoded)
      && decoded.slice(1).split('/').every(segment => segment !== '' && segment !== '.' && segment !== '..');
  } catch { return false; }
}
