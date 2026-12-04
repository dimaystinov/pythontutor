(() => {
  if (window !== window.top) return;
  const storageKey = 'pythontutor-window-zoom';
  const clamp = value => Math.min(3, Math.max(0.5, value));
  let zoom = 1;
  try {
    const saved = Number(localStorage.getItem(storageKey));
    if (Number.isFinite(saved) && saved > 0) zoom = clamp(saved);
  } catch (_) {}
  let frame = 0;
  let gestureStart = null;
  let pending = false;

  async function apply() {
    frame = 0;
    if (pending) return;
    const value = zoom;
    pending = true;
    try {
      await window.__TAURI_INTERNALS__.invoke('set_page_zoom', { value });
      try { localStorage.setItem(storageKey, String(value)); } catch (_) {}
    } catch (error) {
      console.error('Unable to change page zoom', error);
    } finally {
      pending = false;
      if (zoom !== value) schedule();
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(apply);
  }
  function change(value) {
    zoom = clamp(value);
    schedule();
  }
  window.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    let value;
    if (['Equal', 'NumpadAdd'].includes(event.code) || ['+', '='].includes(event.key)) value = zoom + 0.1;
    else if (['Minus', 'NumpadSubtract'].includes(event.code) || event.key === '-') value = zoom - 0.1;
    else if (['Digit0', 'Numpad0'].includes(event.code) || event.key === '0') value = 1;
    else return;
    event.preventDefault();
    event.stopImmediatePropagation();
    change(Math.round(value * 100) / 100);
  }, true);
  window.addEventListener('wheel', event => {
    if (!(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    if (gestureStart !== null) return;
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    change(zoom * Math.exp(-Math.max(-100, Math.min(100, pixels)) * 0.002));
  }, { passive: false, capture: true });
  window.addEventListener('gesturestart', event => {
    event.preventDefault();
    gestureStart = zoom;
  }, { passive: false });
  window.addEventListener('gesturechange', event => {
    event.preventDefault();
    if (gestureStart !== null && Number.isFinite(event.scale) && event.scale > 0) change(gestureStart * event.scale);
  }, { passive: false });
  window.addEventListener('gestureend', event => {
    event.preventDefault();
    gestureStart = null;
  }, { passive: false });
  schedule();
})();
