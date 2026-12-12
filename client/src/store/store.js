import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice.js";

/**
 * Create the app-wide Redux store and register the authentication reducer.
 * Keeping the reducer under the `auth` key makes session state available as
 * `state.auth` to components and later API thunks.
 */
const store = configureStore({
  reducer: {
    auth: authReducer,
  },
});

// Export the single store instance that the React Redux Provider shares with the app.
export default store;
