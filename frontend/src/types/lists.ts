import { mediaDisplayTitle, type MediaItem, type MediaType } from '@/types/media';

// A title in a list that is not in the library.
export interface ListTitle {
  external_id: string;
  title: string;
  media_type: MediaType;
  poster_path: string | null;
}

// Exactly one of the two is set; as soon as a missing title is in the library, the server sends its entry.
export type MediaListItem = { id: number; position: number } & (
  | { entry: MediaItem; missing?: null }
  | { entry: null; missing: ListTitle }
);

export function listItemTitle(item: MediaListItem): string {
  return item.entry ? mediaDisplayTitle(item.entry) : item.missing.title;
}

export interface MediaList {
  id: number;
  username: string;
  name: string;
  description: string | null;
  items: MediaListItem[];
}

export interface MediaListWrite {
  name: string;
  description: string | null;
}
