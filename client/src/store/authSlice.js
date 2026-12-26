import { createSlice } from "@reduxjs/toolkit";

/**
 * Initial authentication state shared across the entire React app.
 *
 * - user: Holds the logged-in user's details ({ _id, firstName, lastName, email, phone, role })
 *   returned by the backend, or null when no one is logged in.
 * - isLoggedIn: Boolean flag so components (Navbar, route guards, etc.) can quickly
 *   check whether a user session is active.
 * - checked: Starts as false and becomes true once the initial GET /api/auth/me
 *   session check finishes. This prevents protected routes from redirecting before
 *   the app knows whether the user already has a valid session cookie.
 * - viewMode: UI mode ("host" or "traveller") used to toggle host-only UI on/off
 *   for host accounts without changing their actual backend `user.role`.
 */
const initialState = {
  user: null,
  isLoggedIn: false,
  checked: false,
  viewMode: "traveller",
};

/**
 * Redux Toolkit slice for authentication state ("auth").
 *
 * We use plain synchronous reducers (setAuth / updateUser / clearAuth / toggleViewMode)
 * instead of async thunks or extraReducers. Components (App, LoginPage, Navbar,
 * ProfilePage) call fetch() directly and dispatch one of these simple actions with the result.
 */
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Save the user returned by /api/auth/me or /api/auth/login and mark auth as checked.
    // Hosts start in "host" viewMode; guests (or logged-out visitors) use "traveller".
    setAuth: function (state, action) {
      state.user = action.payload.user;
      state.isLoggedIn = Boolean(action.payload.isLoggedIn);
      state.checked = true;
      state.viewMode =
        action.payload.isLoggedIn && action.payload.user?.role === "host"
          ? "host"
          : "traveller";
    },
    // Refresh the stored user object (e.g. after editing profile details) without
    // changing isLoggedIn, checked, or a host's currently selected viewMode.
    updateUser: function (state, action) {
      state.user = action.payload;
    },
    // Reset auth state on logout or when the initial session check fails
    clearAuth: function (state) {
      state.user = null;
      state.isLoggedIn = false;
      state.checked = true;
      state.viewMode = "traveller";
    },
    // Toggle between "host" and "traveller" UI modes (only affects host accounts)
    toggleViewMode: function (state) {
      if (state.user?.role !== "host") {
        return;
      }
      state.viewMode = state.viewMode === "host" ? "traveller" : "host";
    },
  },
});

// Export action creators so components can dispatch setAuth(...), updateUser(...), clearAuth(), and toggleViewMode()
export const { setAuth, updateUser, clearAuth, toggleViewMode } = authSlice.actions;

// Export the generated reducer function so store.js can mount it under `auth`
export default authSlice.reducer;
