import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice.js";
import favouritesReducer from "./favouritesSlice.js";

/**
 * Create the app-wide Redux store and register the `auth` and `favourites` reducers.
 * Keeping them under `auth` and `favourites` makes session and favourite-home state
 * available as `state.auth` and `state.favourites` throughout the app.
 */
const store = configureStore({
  reducer: {
    auth: authReducer,
    favourites: favouritesReducer,
  },
});

// Export the single store instance that the React Redux Provider shares with the app.
export default store;
