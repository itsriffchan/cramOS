import { useLayoutEffect, useRef } from 'preact/hooks';
import type { TargetedPointerEvent, TargetedKeyboardEvent } from 'preact';
import type { WindowAction, WindowId, WindowState } from '../features/desktop/windows';
import { changeWindow, relativeBounds, resolveBounds, type WindowArea, type WindowGesture, type WindowRect } from '../features/desktop/geometry';

interface Gesture {
  pointer: number; handle: HTMLElement; kind: WindowGesture; x: number; y: number;
  start: WindowRect; last: WindowRect; area: WindowArea;
}

/** Pointer frames touch only this element; the window reducer runs on release. */
export function useWindowGeometry(id: WindowId, state: WindowState, onAction: (action: WindowAction) => void) {
  const frame = useRef<HTMLElement>(null), gesture = useRef<Gesture | null>(null), pending = useRef<number | null>(null);
  function measure() {
    const node = frame.current!, parent = node.parentElement!, stage = parent.getBoundingClientRect(), rect = node.getBoundingClientRect();
    const taskbar = Number.parseFloat(getComputedStyle(parent).getPropertyValue('--taskbar-height')) || 48;
    return { area: { width: Math.max(17, stage.width), height: Math.max(17, stage.height - taskbar) }, rect: { x: rect.left - stage.left, y: rect.top - stage.top, width: rect.width, height: rect.height } };
  }
  function paint(rect: WindowRect) {
    if (!frame.current) return;
    Object.assign(frame.current.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.width}px`, height: `${rect.height}px`, right: 'auto', bottom: 'auto', maxWidth: 'none', maxHeight: 'none' });
  }
  function restore() {
    const node = frame.current;
    if (!node) return;
    for (const property of ['left', 'top', 'width', 'height', 'right', 'bottom', 'max-width', 'max-height']) node.style.removeProperty(property);
    if (state.bounds && !state.maximized) paint(resolveBounds(state.bounds, measure().area));
  }
  function clearGesture() {
    if (pending.current !== null) { cancelAnimationFrame(pending.current); pending.current = null; }
    const active = gesture.current; gesture.current = null;
    frame.current?.removeAttribute('data-gesture');
    frame.current?.style.removeProperty('transform'); frame.current?.style.removeProperty('will-change');
    if (active?.handle.hasPointerCapture?.(active.pointer)) {
      try { active.handle.releasePointerCapture(active.pointer); } catch { /* The browser may already have cancelled this pointer. */ }
    }
  }
  function cancel() { clearGesture(); restore(); }
  useLayoutEffect(() => {
    restore();
    const resize = () => cancel();
    window.addEventListener('resize', resize);
    return () => { window.removeEventListener('resize', resize); clearGesture(); };
  }, [state.bounds, state.maximized, state.snap]);

  function begin(event: TargetedPointerEvent<HTMLElement>, kind: WindowGesture) {
    if (state.maximized || event.button !== 0 || event.isPrimary === false || gesture.current) return;
    if (event.currentTarget.tagName === 'HEADER' && event.target instanceof Element && event.target.closest('button, a, input, select, textarea')) return;
    const { area, rect } = measure(), handle = event.currentTarget;
    handle.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    onAction({ type: 'focus', id });
    if (handle.tagName === 'BUTTON') handle.focus(); else frame.current?.querySelector('h2')?.focus();
    gesture.current = { pointer: event.pointerId, handle, kind, x: event.clientX, y: event.clientY, start: rect, last: rect, area };
    frame.current?.setAttribute('data-gesture', kind);
    if (kind === 'move' && frame.current) frame.current.style.willChange = 'transform';
  }
  function move(event: TargetedPointerEvent<HTMLElement>) {
    const active = gesture.current;
    if (!active || active.pointer !== event.pointerId) return;
    active.last = changeWindow(active.start, active.area, active.kind, event.clientX - active.x, event.clientY - active.y);
    if (pending.current === null) pending.current = requestAnimationFrame(() => {
      pending.current = null;
      const active = gesture.current;
      if (!active || !frame.current) return;
      if (active.kind === 'move') frame.current.style.transform = `translate3d(${active.last.x - active.start.x}px, ${active.last.y - active.start.y}px, 0)`;
      else paint(active.last);
    });
  }
  function end(event: TargetedPointerEvent<HTMLElement>) {
    const active = gesture.current;
    if (!active || active.pointer !== event.pointerId) return;
    active.last = changeWindow(active.start, active.area, active.kind, event.clientX - active.x, event.clientY - active.y);
    const { last, area } = active;
    clearGesture(); paint(last);
    onAction({ type: 'layout', id, bounds: relativeBounds(last, area) });
  }
  const pointer = {
    onPointerMove: move, onPointerUp: end,
    onPointerCancel: (event: TargetedPointerEvent<HTMLElement>) => { if (gesture.current?.pointer === event.pointerId) cancel(); },
    onLostPointerCapture: (event: TargetedPointerEvent<HTMLElement>) => { if (gesture.current?.pointer === event.pointerId) cancel(); },
  };
  const escape = (event: TargetedKeyboardEvent<HTMLElement>) => { if (event.key === 'Escape' && gesture.current) { event.preventDefault(); event.stopPropagation(); cancel(); } };
  return { frame, begin, pointer, escape };
}
