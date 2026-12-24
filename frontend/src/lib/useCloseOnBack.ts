import { useEffect, useEffectEvent } from 'react';

// Marks the one extra history entry that exists while any overlay is open. It lives in history.state so it is
// still recognised after a reload.
const MARKER = 'mvModal';

// Open overlays, the topmost last. They share the extra entry: "back" steps off it and closes the topmost one,
// and as long as another one stays open the app steps onto it again.
const overlays: { onBack: () => void }[] = [];
let listening = false;
// Our own history.back() is on its way; its popstate must not close anything.
let leaving = false;
// A router.replace() is about to overwrite the extra entry.
let replacing = false;

const onMarker = () => Boolean(window.history.state?.[MARKER]);

// True while the browser stands on the extra entry of an open (or just closing) overlay.
export const isOverlayEntry = onMarker;

// Nothing open any more (closed by a button, reloaded while open, or reached with "forward"): step off the extra entry.
function leave() {
  if (overlays.length > 0 || leaving || replacing || !onMarker()) return;
  leaving = true;
  window.history.back();
}

// Deferred, so an overlay that closes and its successor that opens can hand the entry over.
const leaveSoon = () => window.setTimeout(leave);

function onPopState() {
  const own = leaving;
  leaving = false;
  replacing = false;
  if (onMarker()) {
    leaveSoon();
    return;
  }
  if (overlays.length === 0) return;
  if (!own) overlays[overlays.length - 1].onBack();
  // Still something open: return to the entry that is still ahead. Chrome's back button skips entries that
  // are pushed again without a click in between.
  window.setTimeout(() => {
    if (overlays.length > 0 && !onMarker()) window.history.forward();
  });
}

// Makes the browser's back button (and the Android back gesture) call onBack while `open`. Use it in every dialog
// and drawer; with several open, only the topmost one is asked.
// onBack may refuse to close or open a question; the next back press then calls it again.
export function useCloseOnBack(open: boolean, onBack: () => void) {
  const handleBack = useEffectEvent(onBack);

  useEffect(() => {
    if (!listening) {
      listening = true;
      window.addEventListener('popstate', onPopState);
      leaveSoon();
    }
    if (!open) return;

    const overlay = { onBack: () => handleBack() };
    overlays.push(overlay);
    replacing = false;
    // Spreading keeps the Next.js router state; without it Next reloads the page on popstate.
    if (overlays.length === 1 && !onMarker()) {
      window.history.pushState({ ...window.history.state, [MARKER]: true }, '');
    }
    return () => {
      overlays.splice(overlays.indexOf(overlay), 1);
      leaveSoon();
    };
  }, [open]);
}

// Call right before a router.replace() (or as onNavigate of a <Link replace>) that leaves the page from inside an
// overlay: the new page takes the place of the extra entry instead of racing with the step back.
export function replaceOverlayEntry() {
  replacing = true;
}
