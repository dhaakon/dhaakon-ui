import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(cleanup);

// Layout is covered in real Chrome. These DOM shims support RAC interactions in jsdom.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
// A test file may opt out of jsdom (`// @vitest-environment node`) to exercise server
// rendering for real; there is no DOM to shim there.
const hasDom = typeof window !== 'undefined';
if (hasDom && !globalThis.PointerEvent) globalThis.PointerEvent = MouseEvent as typeof PointerEvent;
if (hasDom) Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query: string) => ({
    matches: false, media: query, onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
    dispatchEvent: () => false,
  })),
});
if (hasDom) {
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
}
