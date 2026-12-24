export interface Friend {
  username: string;
  avatar_path: string | null;
  // open: can be viewed; waiting: once they add you too; closed: lets nobody in.
  access: 'open' | 'waiting' | 'closed';
}

// Someone who added the logged-in user.
export interface Follower {
  username: string;
  avatar_path: string | null;
  added_back: boolean;
  can_see_me: boolean;
}

export interface FriendEntry {
  username: string;
  avatar_path: string | null;
  status: string;
  rating: number | null;
  finished_at: string | null;
}
