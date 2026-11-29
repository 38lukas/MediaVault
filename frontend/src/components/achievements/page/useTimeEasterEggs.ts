import { useEffect } from 'react';
import { useUnlockSecret } from '../SecretAchievements';

export const AFK_MS = 5 * 60 * 1000;

// Easter eggs of this page: being here at 13:37, and leaving it untouched for five minutes.
export function useTimeEasterEggs() {
  const unlockSecret = useUnlockSecret();
  useEffect(() => {
    const checkLeet = () => {
      const now = new Date();
      if (now.getHours() === 13 && now.getMinutes() === 37) unlockSecret('leet');
    };
    checkLeet();
    const clock = window.setInterval(checkLeet, 15000);

    let idle = 0;
    const restart = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (document.visibilityState === 'visible') unlockSecret('afk');
        else restart();
      }, AFK_MS);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'];
    events.forEach((name) => window.addEventListener(name, restart, { passive: true }));
    restart();
    return () => {
      window.clearInterval(clock);
      window.clearTimeout(idle);
      events.forEach((name) => window.removeEventListener(name, restart));
    };
  }, [unlockSecret]);
}
