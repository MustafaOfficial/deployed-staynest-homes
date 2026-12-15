import { createSlice } from "@reduxjs/toolkit";

/**
 * Initial authentication state shared across the entire React app.
 *
 * - user: Holds the logged-in user's details ({ _id, firstName, lastName, email, role })
 *   returned by the backend, or null when no one is logged in.
 * - isLoggedIn: Boolean flag so components (Navbar, route guards, etc.) can quickly
 *   check whether a user session is active.
 * - checked: Starts as false and becomes true once the initial GET /api/auth/me
 *   session check finishes. This prevents protected routes from redirecting before
 *   the app knows whether the user already has a valid session cookie.
 */
const initialState = {
  user: null,
  isLoggedIn: false,
  checked: false,
};

/**
 * Redux Toolkit slice for authentication state ("auth").
 *
 * We use plain synchronous reducers (setAuth / clearAuth) instead of async thunks
 * or extraReducers. Components (App, LoginPage, Navbar) call fetch() directly
 * and dispatch one of these simple actions with the result.
 */
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Save the user returned by /api/auth/me or /api/auth/login and mark auth as checked
    setAuth: function (state, action) {
      state.user = action.payload.user;
      state.isLoggedIn = Boolean(action.payload.isLoggedIn);
      state.checked = true;
    },
    // Reset auth state on logout or when the initial session check fails
    clearAuth: function (state) {
      state.user = null;
      state.isLoggedIn = false;
      state.checked = true;
    },
  },
});

// Export action creators so components can dispatch setAuth(...) and clearAuth()
export const { setAuth, clearAuth } = authSlice.actions;

// Export the generated reducer function so store.js can mount it under `auth`
export default authSlice.reducer;
