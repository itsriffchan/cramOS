import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeWindow, clampWindow, relativeBounds, resolveBounds, validBounds } from '../../src/features/desktop/geometry';
import { defaultWindows, restoreWindows, updateWindows } from '../../src/features/desktop/windows';

test('moving and resizing keep the title and resize corner inside the area above the taskbar', () => {
  const area = { width: 1280, height: 752 }, start = { x: 150, y: 20, width: 700, height: 600 };
  assert.deepEqual(changeWindow(start, area, 'move', -10000, 10000), { x: 8, y: 144, width: 700, height: 600 });
  assert.deepEqual(changeWindow(start, area, 'resize', 10000, 10000), { x: 150, y: 20, width: 1122, height: 724 });
  assert.deepEqual(changeWindow(start, area, 'resize', -10000, -10000), { x: 150, y: 20, width: 480, height: 410 });
  assert.deepEqual(changeWindow(start, area, 'resize-nw', -10000, -10000), { x: 8, y: 8, width: 842, height: 612 });
  assert.deepEqual(changeWindow(start, area, 'resize-nw', 10000, 10000), { x: 370, y: 210, width: 480, height: 410 });
  const small = clampWindow(start, { width: 400, height: 300 });
  assert.deepEqual(small, { x: 8, y: 8, width: 384, height: 284 });
});

test('relative geometry reclamps for smaller viewports and invalid state cannot enter the reducer', () => {
  const bounds = relativeBounds({ x: 500, y: 100, width: 700, height: 600 }, { width: 1280, height: 752 });
  assert(validBounds(bounds));
  const smaller = resolveBounds(bounds, { width: 800, height: 500 });
  assert(smaller.x + smaller.width <= 792 && smaller.y + smaller.height <= 492);
  assert(smaller.x >= 8 && smaller.y >= 8);
  const state = defaultWindows();
  for (const invalid of [{ ...bounds, x: -1 }, { ...bounds, width: Infinity }, { ...bounds, width: 0 }, { ...bounds, y: .9 }]) {
    assert(!validBounds(invalid));
    assert.equal(updateWindows(state, { type: 'layout', id: 'explorer', bounds: invalid }), state);
  }
});

test('manual geometry survives minimize/close/maximize, snap resets it, and stored pixel geometry is ignored', () => {
  const bounds = { x: .1, y: .1, width: .6, height: .7 };
  let state = updateWindows(defaultWindows(), { type: 'layout', id: 'explorer', bounds });
  for (const type of ['minimize', 'open', 'close', 'open', 'maximize', 'maximize'] as const) state = updateWindows(state, { type, id: 'explorer' });
  assert.deepEqual(state.items.explorer.bounds, bounds);
  state = updateWindows(state, { type: 'maximize', id: 'explorer' });
  assert.equal(updateWindows(state, { type: 'layout', id: 'explorer', bounds }), state);
  state = updateWindows(state, { type: 'snap', id: 'explorer', snap: 'center' });
  assert.equal(state.items.explorer.bounds, undefined);
  assert.equal(restoreWindows({ explorer: { bounds, left: 99999 } }).items.explorer.bounds, undefined);
});
