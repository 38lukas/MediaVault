import { useAppSelector } from '@/redux/hooks';
import { useOwnSettings } from '@/lib/useOwnSettings';
import { TYPE_FILTERS, type TypeFilter } from '@/types/media';

// Type filters to offer and the one that applies. Types the user does not use are left out of the own library;
// a friend's library offers all of them.
export function useTypeFilter(): { types: TypeFilter[]; typeFilter: TypeFilter } {
  const chosen = useAppSelector((state) => state.libraryUi.typeFilter);
  const viewingAs = useAppSelector((state) => state.auth.viewingAs);
  const hidden: readonly TypeFilter[] = useOwnSettings().hidden_media_types ?? [];
  const types = viewingAs ? TYPE_FILTERS : TYPE_FILTERS.filter((type) => !hidden.includes(type));
  return { types, typeFilter: types.includes(chosen) ? chosen : 'All' };
}
