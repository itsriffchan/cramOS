import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, test } from 'node:test';
import { installDom } from '../helpers/dom';
import { defaultWindows, updateWindows, type WindowAction } from '../../src/features/desktop/windows';

const dom = installDom();
const { render, screen, cleanup, fireEvent, act } = await import('@testing-library/preact');
const { h } = await import('preact'), { useState } = await import('preact/hooks');
const { WindowFrame } = await import('../../src/ui/WindowFrame');
const queued = new Map<number, FrameRequestCallback>();
let sequence = 0;
beforeEach(() => {
  queued.clear(); sequence = 0;
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: (callback: FrameRequestCallback) => { queued.set(++sequence, callback); return sequence; } });
  Object.defineProperty(globalThis, 'cancelAnimationFrame', { configurable: true, value: (id: number) => queued.delete(id) });
});
afterEach(cleanup); after(() => dom.window.close());
function pointer(node: HTMLElement, type: string, x: number, y: number, id = 1) {
  const event = new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(event, { pointerId: { value: id }, isPrimary: { value: true } });
  fireEvent(node, event);
}
function mount() {
  const actions: WindowAction[] = [], viewport = { width: 1280, height: 800 };
  let childRenders = 0;
  function Content() { childRenders++; return h('input', { 'aria-label': 'Draft answer' }); }
  function Harness() {
    const [windows, setWindows] = useState(defaultWindows);
    const onAction = (action: WindowAction) => { actions.push(action); setWindows(previous => updateWindows(previous, action)); };
    return h('div', { 'data-testid': 'stage', style: { '--taskbar-height': '48px' } },
      windows.items.explorer.open && !windows.items.explorer.minimized && h(WindowFrame, { id: 'explorer', title: 'Test app', icon: 'folder', state: windows.items.explorer, focused: true, level: 0, focusTicket: 0, onAction, children: h(Content, {}) }),
      h('button', { onClick: () => onAction({ type: 'open', id: 'explorer' }) }, 'Reopen'));
  }
  const captured = new WeakMap<HTMLElement, number>();
  Object.assign(dom.window.HTMLElement.prototype, {
    setPointerCapture(this: HTMLElement, id: number) { captured.set(this, id); },
    hasPointerCapture(this: HTMLElement, id: number) { return captured.get(this) === id; },
    releasePointerCapture(this: HTMLElement) { captured.delete(this); },
  });
  render(h(Harness, {}));
  const stage = screen.getByTestId('stage');
  stage.getBoundingClientRect = () => new dom.window.DOMRect(0, 0, viewport.width, viewport.height);
  const frame = () => screen.getByRole('region', { name: 'Test app' });
  const instrument = () => {
    const element = frame();
    element.getBoundingClientRect = () => element.classList.contains('maximized')
      ? new dom.window.DOMRect(12, 8, viewport.width - 24, viewport.height - 64)
      : new dom.window.DOMRect(Number.parseFloat(element.style.left) || 150, Number.parseFloat(element.style.top) || 20, Number.parseFloat(element.style.width) || 700, Number.parseFloat(element.style.height) || 600);
  };
  instrument();
  const flush = () => act(() => { const callbacks = [...queued.values()]; queued.clear(); callbacks.forEach(callback => callback(0)); });
  return { actions, viewport, frame, instrument, flush, renders: () => childRenders };
}

test('pointer movement coalesces to one frame without child rerenders or reducer commits until release', () => {
  const { frame, actions, flush, renders } = mount(), bar = frame().querySelector('header')!;
  let reachedDocument = false;
  const outside = () => { reachedDocument = true; };
  document.addEventListener('pointerdown', outside, { once: true });
  pointer(bar, 'pointerdown', 200, 30);
  document.removeEventListener('pointerdown', outside);
  assert(reachedDocument, 'outside-menu dismissal must still receive the pointer event');
  const before = renders();
  for (let x = 210; x <= 400; x += 10) pointer(bar, 'pointermove', x, 80);
  assert.equal(queued.size, 1); assert.equal(actions.filter(action => action.type === 'layout').length, 0);
  flush(); assert.equal(frame().style.transform, 'translate3d(200px, 50px, 0)'); assert.equal(frame().style.left, ''); assert.equal(renders(), before);
  pointer(bar, 'pointerup', 420, 90);
  assert.equal(actions.filter(action => action.type === 'layout').length, 1);
  assert.equal(frame().style.left, '370px'); assert.equal(frame().hasAttribute('data-gesture'), false);
});

test('title-bar drags ignore other pointers, and Escape/capture loss roll back previews', () => {
  const { frame, actions, flush } = mount(), bar = frame().querySelector('header')!;
  assert.equal(screen.queryByRole('button', { name: 'Resize Test app' }), null);
  pointer(bar, 'pointerdown', 200, 30);
  pointer(bar, 'pointermove', 9000, 9000, 2); assert.equal(queued.size, 0);
  pointer(bar, 'pointermove', 400, 80); flush();
  assert.equal(frame().style.transform, 'translate3d(200px, 50px, 0)');
  fireEvent.keyDown(frame(), { key: 'Escape' }); assert.equal(frame().style.transform, '');
  assert.equal(actions.filter(action => action.type === 'layout').length, 0);
  pointer(bar, 'pointerdown', 200, 30); pointer(bar, 'pointermove', 240, 40); flush();
  pointer(bar, 'lostpointercapture', 240, 40); assert.equal(frame().style.transform, '');
  pointer(bar, 'pointerdown', 200, 30); pointer(bar, 'pointermove', 240, 40);
  pointer(bar, 'pointercancel', 240, 40); assert.equal(queued.size, 0);
  pointer(bar, 'pointerdown', 200, 30); pointer(bar, 'pointerup', 216, 30);
  assert.equal(frame().style.left, '166px');
});

test('dragged geometry survives maximize/reopen and reclamps when the viewport shrinks', () => {
  const { frame, viewport, instrument } = mount(), bar = () => frame().querySelector('header')!;
  pointer(bar(), 'pointerdown', 200, 30); pointer(bar(), 'pointerup', 216, 30);
  assert.equal(frame().style.left, '166px');
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowRight' }); assert.equal(frame().style.left, '166px');
  fireEvent.click(screen.getByRole('button', { name: 'Maximize Test app' })); assert.equal(frame().style.left, '');
  fireEvent.click(screen.getByRole('button', { name: 'Restore Test app' })); assert.equal(frame().style.left, '166px');
  fireEvent.click(screen.getByRole('button', { name: 'Minimize Test app' })); assert.equal(screen.queryByRole('region', { name: 'Test app' }), null);
  fireEvent.click(screen.getByRole('button', { name: 'Reopen' })); instrument(); assert.equal(frame().style.left, '166px');
  viewport.width = 800; viewport.height = 600; fireEvent(window, new dom.window.Event('resize'));
  assert(Number.parseFloat(frame().style.left) + Number.parseFloat(frame().style.width) <= 792);
  assert(Number.parseFloat(frame().style.top) + Number.parseFloat(frame().style.height) <= 544);
  assert.equal(screen.queryByRole('button', { name: 'Move Test app' }), null);
});

test('unmount cancels queued work and title-bar controls do not initiate drags', () => {
  const { frame, actions } = mount(), close = screen.getByRole('button', { name: 'Close Test app' });
  pointer(close, 'pointerdown', 800, 30); assert.equal(frame().hasAttribute('data-gesture'), false);
  const bar = frame().querySelector('header')!;
  pointer(bar, 'pointerdown', 200, 30); pointer(bar, 'pointermove', 240, 40); assert.equal(queued.size, 1);
  fireEvent.click(close); assert.equal(queued.size, 0); assert.equal(actions.filter(action => action.type === 'layout').length, 0);
});

test('edge and corner resize handles coalesce frames, commit bounds on release, and disappear when maximized', () => {
  const { frame, actions, flush, renders } = mount();
  const handle = frame().querySelector<HTMLElement>('.window-resize-se')!;
  assert(handle);
  pointer(handle, 'pointerdown', 850, 620);
  const before = renders();
  pointer(handle, 'pointermove', 910, 650);
  pointer(handle, 'pointermove', 950, 670);
  assert.equal(queued.size, 1); assert.equal(actions.filter(action => action.type === 'layout').length, 0);
  flush();
  assert.equal(frame().style.width, '800px'); assert.equal(frame().style.height, '650px');
  assert.equal(renders(), before);
  pointer(handle, 'pointerup', 950, 670);
  assert.equal(actions.filter(action => action.type === 'layout').length, 1);
  fireEvent.click(screen.getByRole('button', { name: 'Maximize Test app' }));
  assert.equal(frame().querySelector('.window-resize-se'), null);
});
