import { useMediaQuery, useTheme } from '@mui/material';
import { useUrlParam } from '@/lib/useUrlParam';

// Marks history entries opened from the overview, so "back" can step back instead of adding an entry.
const FROM_OVERVIEW = 'mvListFromOverview';

// The open list lives in the URL (?list=). Null is the overview on phones and the first list on larger screens.
export function useOpenList() {
  const [id, setId] = useUrlParam('list');
  const theme = useTheme();
  const oneColumn = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });

  const open = (next: string) => {
    if (oneColumn) window.history.pushState({ [FROM_OVERVIEW]: true }, '', `/lists?list=${next}`);
    else setId(next);
    window.scrollTo(0, 0);
  };

  const back = () => {
    if (window.history.state?.[FROM_OVERVIEW]) window.history.back();
    else setId(null);
  };

  return { id, open, back, setId, oneColumn };
}
