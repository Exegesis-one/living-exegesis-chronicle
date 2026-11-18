// The mouse wheel zooms the globe and the ground. While the pointer is over anything marked data-wheel-zoom the page must not scroll as well.
// React's onWheel is passive and cannot stop the page, so one listener on the document does it for every such element.
if (typeof document !== 'undefined' && !(globalThis as { __wheelLock?: boolean }).__wheelLock) {
  (globalThis as { __wheelLock?: boolean }).__wheelLock = true;
  document.addEventListener('wheel', e => { const t = e.target as Element | null; if (t && typeof t.closest === 'function' && t.closest('[data-wheel-zoom]')) e.preventDefault(); }, { passive: false });
}
export {};
