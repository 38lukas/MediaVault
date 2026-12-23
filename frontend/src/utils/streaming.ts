import type { MediaItem } from '@/types/media';
import type { LibraryStreaming, StreamingInfo, StreamingService } from '@/types/streaming';

const STREAMED_TYPES = ['Movie', 'Series', 'Anime'];

// Key of an entry's title, the same as title_key() in backend app/services/streaming.py. Seasons share their show's.
export function streamingKey(mediaType: string, externalId: string): string | null {
  if (!STREAMED_TYPES.includes(mediaType)) return null;
  const match = externalId.trim().match(mediaType === 'Movie' ? /^tmdb_(movie)_(\d+)$/ : /^tmdb_(tv)_(\d+)(?:_s\d+)?$/);
  return match && `${match[1]}_${match[2]}`;
}

export function streamingInfo(item: MediaItem, streaming: LibraryStreaming | undefined): StreamingInfo | undefined {
  const key = streamingKey(item.media_type, item.external_id);
  return key ? streaming?.titles[key] : undefined;
}

export interface StreamingOption {
  service: StreamingService;
  count: number;
}

// Every service that has one of the entries, the one with the most first.
export function countServices(items: readonly MediaItem[], streaming: LibraryStreaming | undefined): StreamingOption[] {
  const options = new Map<number, StreamingOption>();
  for (const item of items) {
    for (const service of streamingInfo(item, streaming)?.services ?? []) {
      const option = options.get(service.id);
      if (option) option.count += 1;
      else options.set(service.id, { service, count: 1 });
    }
  }
  return [...options.values()].sort((a, b) => b.count - a.count || a.service.name.localeCompare(b.service.name));
}
