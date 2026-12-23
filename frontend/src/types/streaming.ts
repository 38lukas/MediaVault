export interface StreamingService {
  id: number;
  name: string;
  logo: string | null;
}

// Where a title can be streamed in Germany.
export interface StreamingInfo {
  services: StreamingService[]; // Included in a subscription or free.
  rentable: boolean;
  link: string | null;
}

export interface LibraryStreaming {
  titles: Record<string, StreamingInfo>; // By streamingKey().
  complete: boolean; // False: more titles are waiting to be looked up.
}
