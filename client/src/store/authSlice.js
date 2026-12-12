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
 * `reducers` is intentionally empty for now because auth state updates will be
 * driven by async API thunks (fetchMe, login, logout) added in Steps 4.4 and 4.6
 * via `extraReducers`.
 */
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {},
});

// Export the generated reducer function so store.js can mount it under `auth`
export default authSlice.reducer;
