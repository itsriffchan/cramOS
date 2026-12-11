export interface WindowRect { x: number; y: number; width: number; height: number }
export interface WindowArea { width: number; height: number }
export type RelativeBounds = WindowRect;
export type WindowGesture = 'move' | 'resize';
const gap = 8;
const limit = (value: number, low: number, high: number) => Math.max(low, Math.min(Number.isFinite(value) ? value : low, high));

export function validBounds(value: RelativeBounds): boolean {
  return [value.x, value.y, value.width, value.height].every(Number.isFinite)
    && value.x >= 0 && value.y >= 0 && value.width > 0 && value.height > 0
    && value.x + value.width <= 1.000001 && value.y + value.height <= 1.000001;
}
/** Area excludes the taskbar. Keep every control reachable, including after zoom. */
export function clampWindow(rect: WindowRect, area: WindowArea): WindowRect {
  const maxWidth = Math.max(1, area.width - gap * 2), maxHeight = Math.max(1, area.height - gap * 2);
  const width = limit(rect.width, Math.min(480, maxWidth), maxWidth);
  const height = limit(rect.height, Math.min(410, maxHeight), maxHeight);
  return { width, height, x: limit(rect.x, gap, Math.max(gap, area.width - width - gap)), y: limit(rect.y, gap, Math.max(gap, area.height - height - gap)) };
}
export function changeWindow(start: WindowRect, area: WindowArea, kind: WindowGesture, dx: number, dy: number): WindowRect {
  const rect = clampWindow(start, area);
  if (kind === 'move') return clampWindow({ ...rect, x: rect.x + dx, y: rect.y + dy }, area);
  const maxWidth = Math.max(1, area.width - rect.x - gap), maxHeight = Math.max(1, area.height - rect.y - gap);
  return { ...rect, width: limit(rect.width + dx, Math.min(480, maxWidth), maxWidth), height: limit(rect.height + dy, Math.min(410, maxHeight), maxHeight) };
}
export function relativeBounds(rect: WindowRect, area: WindowArea): RelativeBounds {
  const safe = clampWindow(rect, area);
  return { x: safe.x / area.width, y: safe.y / area.height, width: safe.width / area.width, height: safe.height / area.height };
}
export function resolveBounds(bounds: RelativeBounds, area: WindowArea): WindowRect {
  return clampWindow({ x: bounds.x * area.width, y: bounds.y * area.height, width: bounds.width * area.width, height: bounds.height * area.height }, area);
}
