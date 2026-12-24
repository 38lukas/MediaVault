import { useSearchParams } from 'next/navigation';
import { isOverlayEntry } from '@/lib/useCloseOnBack';

// One value of the address (?name=), so reload and the back button bring it back. Null = not in the address.
// Changing it adds no history entry. The page needs a Suspense boundary (static export).
export function useUrlParam(name: string): [string | null, (value: string | null) => void] {
  const current = useSearchParams().get(name);

  const set = (value: string | null) => {
    const write = () => {
      const url = new URL(window.location.href);
      if (value == null) url.searchParams.delete(name);
      else url.searchParams.set(name, value);
      // Without the old state: Next.js only takes over the new address then, and adds its router state itself.
      window.history.replaceState(null, '', url);
    };
    // The extra entry of an overlay is dropped when it closes; write to the page's own entry after that.
    if (isOverlayEntry()) window.addEventListener('popstate', write, { once: true });
    else write();
  };

  return [current, set];
}
