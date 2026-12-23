import { useEffect, useEffectEvent } from 'react';

// Marks the extra history entry. It lives in history.state so it is still recognised after a reload.
const MARKER = 'mvModal';

const onMarker = () => Boolean(window.history.state?.[MARKER]);

const leaveMarker = () => {
  if (onMarker()) window.history.back();
};

// Makes the browser's back button (and the Android back gesture) call onBack while `open`.
// onBack may refuse to close; the next back press then calls it again.
export function useCloseOnBack(open: boolean, onBack: () => void) {
  const handleBack = useEffectEvent(onBack);

  useEffect(() => {
    if (!open) {
      // Closed by a button, reloaded while open, or reached with "forward": step off the extra entry.
      // Deferred so a strict-mode remount can cancel it.
      const timer = window.setTimeout(leaveMarker);
      window.addEventListener('popstate', leaveMarker);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('popstate', leaveMarker);
      };
    }

    // Spreading keeps the Next.js router state; without it Next reloads the page on popstate.
    if (!onMarker()) window.history.pushState({ ...window.history.state, [MARKER]: true }, '');
    let stillOpen = true;
    const onPopState = () => {
      if (onMarker()) return;
      handleBack();
      // Still open: return to the entry that is still ahead. Chrome's back button skips entries that
      // are pushed again without a click in between.
      window.setTimeout(() => {
        if (stillOpen) window.history.forward();
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      stillOpen = false;
      window.removeEventListener('popstate', onPopState);
    };
  }, [open]);
}
