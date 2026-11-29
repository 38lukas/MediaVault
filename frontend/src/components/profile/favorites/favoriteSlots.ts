import type {
  FavoriteCategory,
  FavoriteGroup,
  FavoriteSlot,
} from '@/types/profile';

export const SLOT_COUNT = 5;

export function emptySlot(slot: number): FavoriteSlot {
  return {
    slot,
    title: null,
    media_type: null,
    external_id: null,
    poster_path: null,
    is_number_one: false,
  };
}

export function slotsFor(
  favorites: FavoriteGroup[] | undefined,
  category: FavoriteCategory,
): FavoriteSlot[] {
  const group = favorites?.find((item) => item.category === category);
  return Array.from({ length: SLOT_COUNT }, (_, slot) => {
    return group?.slots.find((item) => item.slot === slot) ?? emptySlot(slot);
  });
}
