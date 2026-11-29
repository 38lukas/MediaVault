import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SyncChange } from '@/redux/api/types';
import { clearUsername } from './authSlice';

// 'review': changes wait for the user's decision; 'report': already saved, shown read-only.
export type SteamDialogMode = 'review' | 'report';

interface SteamSyncState {
  dialog: { mode: SteamDialogMode; changes: SyncChange[]; syncedAt: string } | null;
}

const initialState: SteamSyncState = { dialog: null };

// Steam sync dialog shown on top of any page.
const steamSyncSlice = createSlice({
  name: 'steamSync',
  initialState,
  reducers: {
    openSteamDialog(state, action: PayloadAction<NonNullable<SteamSyncState['dialog']>>) {
      state.dialog = action.payload;
    },
    closeSteamDialog(state) {
      state.dialog = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(clearUsername, () => initialState);
  },
});

export const { openSteamDialog, closeSteamDialog } = steamSyncSlice.actions;
export default steamSyncSlice.reducer;
