import { validBounds, type RelativeBounds } from './geometry';
export const windowIds = ['explorer', 'reviewers', 'assessments', 'practice', 'reader', 'study'] as const;
export type WindowId = typeof windowIds[number];
export type Snap = 'center' | 'left' | 'right';
export interface WindowState { open: boolean; minimized: boolean; snap: Snap; maximized: boolean; bounds?: RelativeBounds }
export interface Windows { items: Record<WindowId, WindowState>; order: WindowId[] }
export type WindowAction = { type: 'open' | 'focus' | 'minimize' | 'close' | 'maximize'; id: WindowId } | { type: 'snap'; id: WindowId; snap: Snap } | { type: 'layout'; id: WindowId; bounds: RelativeBounds };
export const defaultWindows = (): Windows => ({
  items: Object.fromEntries(windowIds.map(id => [id, { open: id === 'explorer', minimized: false, snap: 'center', maximized: false }])) as Record<WindowId, WindowState>, order: ['explorer'],
});
export function updateWindows(state: Windows, action: WindowAction): Windows {
  const current = state.items[action.id];
  if (action.type !== 'open' && !current.open) return state;
  if (action.type === 'layout' && (current.maximized || !validBounds(action.bounds))) return state;
  const next = { ...current };
  if (action.type === 'open') { next.open = true; next.minimized = false; }
  if (action.type === 'minimize') next.minimized = true;
  if (action.type === 'close') { next.open = false; next.minimized = false; }
  if (action.type === 'maximize') next.maximized = !current.maximized;
  if (action.type === 'snap') { next.snap = action.snap; next.maximized = false; delete next.bounds; }
  if (action.type === 'layout') { next.bounds = { ...action.bounds }; next.snap = 'center'; }
  let order = state.order.filter(id => id !== action.id);
  if (next.open && !next.minimized) order = [...order, action.id];
  return { items: { ...state.items, [action.id]: next }, order };
}

export function restoreWindows(value: unknown): Windows {
  const state = defaultWindows();
  if (!value || typeof value !== 'object') return state;
  for (const id of windowIds) {
    const item = (value as Record<string, unknown>)[id];
    if (!item || typeof item !== 'object') continue;
    const { snap, maximized } = item as Partial<WindowState>;
    if (snap === 'center' || snap === 'left' || snap === 'right') state.items[id].snap = snap;
    if (typeof maximized === 'boolean') state.items[id].maximized = maximized;
  }
  return state;
}
