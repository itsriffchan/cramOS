export const preference = {
  read(key: string): unknown { try { const value = localStorage.getItem(key); return value === null ? null : JSON.parse(value); } catch { return null; } },
  write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Device preferences are optional. */ } },
};
export type Sort = 'title-asc' | 'title-desc' | 'type' | 'recent';
export const validSort = (value: unknown): Sort => ['title-asc', 'title-desc', 'type', 'recent'].includes(String(value)) ? value as Sort : 'title-asc';
