// The mouse wheel zooms the globe and the ground. While the pointer is over anything marked data-wheel-zoom the page must not scroll as well.
// React's onWheel is passive and cannot stop the page, so one listener on the document does it for every such element.
// This is a called export, not a bare side-effect import: package.json says "sideEffects": false, so a production build drops `import '@/lib/wheel-lock'` and the lock vanishes (it worked in dev, not when published).
export function installWheelLock() {
  if (typeof document === 'undefined' || (globalThis as { __wheelLock?: boolean }).__wheelLock) return;
  (globalThis as { __wheelLock?: boolean }).__wheelLock = true;
  document.addEventListener('wheel', e => { const t = e.target as Element | null; if (t && typeof t.closest === 'function' && t.closest('[data-wheel-zoom]')) e.preventDefault(); }, { passive: false });
}
installWheelLock();
