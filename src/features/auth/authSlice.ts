import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { fetchUserById } from '@/features/auth/authApi';
import type { SafeUser } from '@/types';

const AUTH_STORAGE_KEY = 'lms_auth_user';

export interface AuthState {
  currentUser: SafeUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
}

/** Safely read the saved user session from localStorage (returns null if missing or corrupt). */
function loadStoredUser(): SafeUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SafeUser;
    if (!parsed?.id || !parsed?.email || !parsed?.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredUser(user: SafeUser): void {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
}

function clearStoredUser(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

const storedUser = loadStoredUser();

const initialState: AuthState = {
  currentUser: storedUser,
  isAuthenticated: Boolean(storedUser),
  isInitializing: Boolean(storedUser),
};

/** Re-verify the stored user against db.json on app startup. */
export const verifySession = createAsyncThunk<
  SafeUser,
  void,
  { state: { auth: AuthState } }
>('auth/verifySession', async (_, { getState }) => {
  const user = getState().auth.currentUser;
  if (!user) {
    throw new Error('No saved session');
  }
  return fetchUserById(user.id);
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<SafeUser>) {
      state.currentUser = action.payload;
      state.isAuthenticated = true;
      state.isInitializing = false;
      saveStoredUser(action.payload);
    },
    logout(state) {
      state.currentUser = null;
      state.isAuthenticated = false;
      state.isInitializing = false;
      clearStoredUser();
    },
    finishInitializing(state) {
      state.isInitializing = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(verifySession.fulfilled, (state, action) => {
        state.currentUser = action.payload;
        state.isAuthenticated = true;
        state.isInitializing = false;
        saveStoredUser(action.payload);
      })
      .addCase(verifySession.rejected, (state) => {
        state.currentUser = null;
        state.isAuthenticated = false;
        state.isInitializing = false;
        clearStoredUser();
      });
  },
});

export const { setCredentials, logout, finishInitializing } = authSlice.actions;
export default authSlice.reducer;
