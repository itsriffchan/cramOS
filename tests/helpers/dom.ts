import { JSDOM } from 'jsdom';
import { beforeEach } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';

/** Install a test DOM, not a browser renderer or native accessibility environment. */
export function installDom() {
  beforeEach(() => { Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() }); });
  const dom = new JSDOM('<!doctype html><html data-theme="light"><body></body></html>', { url: 'https://example.test/cramos/', pretendToBeVisual: true });
  for (const key of ['window', 'document', 'location', 'history', 'navigator', 'HTMLElement', 'Element', 'Node', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame'] as const) {
    const value = key === 'window' ? dom.window : dom.window[key];
    Object.defineProperty(globalThis, key, { configurable: true, value: typeof value === 'function' && ['getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame'].includes(key) ? (value as (...args: unknown[]) => unknown).bind(dom.window) : value });
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: dom.window.localStorage });
  return dom;
}
