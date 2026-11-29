import { configureStore } from '@reduxjs/toolkit';
import { mediaApi } from './api';
import authReducer from './slices/authSlice';
import libraryUiReducer from './slices/libraryUiSlice';
import mediaModalReducer from './slices/mediaModalSlice';
import settingsReducer from './slices/settingsSlice';
import steamSyncReducer from './slices/steamSyncSlice';

// Creates the Redux store for a Next.js client tree.
export const makeStore = () =>
  configureStore({
    reducer: {
      [mediaApi.reducerPath]: mediaApi.reducer,
      auth: authReducer,
      libraryUi: libraryUiReducer,
      mediaModal: mediaModalReducer,
      settings: settingsReducer,
      steamSync: steamSyncReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(mediaApi.middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
