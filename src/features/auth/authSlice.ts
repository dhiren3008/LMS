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

function setLoggedInState(state: AuthState, user: SafeUser): void {
  state.currentUser = user;
  state.isAuthenticated = true;
  state.isInitializing = false;
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors so Redux auth state still succeeds.
  }
}

function setLoggedOutState(state: AuthState): void {
  state.currentUser = null;
  state.isAuthenticated = false;
  state.isInitializing = false;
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
      setLoggedInState(state, action.payload);
    },
    logout(state) {
      setLoggedOutState(state);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(verifySession.fulfilled, (state, action) => {
        setLoggedInState(state, action.payload);
      })
      .addCase(verifySession.rejected, (state) => {
        setLoggedOutState(state);
      });
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
