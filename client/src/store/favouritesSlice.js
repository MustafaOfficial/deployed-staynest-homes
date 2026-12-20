import { createSlice } from "@reduxjs/toolkit";
import { clearAuth, setAuth } from "./authSlice.js";

/**
 * Initial favourites state shared across the app.
 *
 * - userId: Tracks which logged-in user (guest or host) owns the currently
 *   loaded favourites list (null when logged out), so switching accounts
 *   directly via /login without logging out first immediately clears stale items.
 * - items: Array of home objects that the logged-in user has saved to their
 *   favourites list (returned by GET /api/favourites).
 * - loading: True while GET /api/favourites is in flight so pages (like
 *   FavouritesPage) can show a loading state instead of an empty list.
 * - loaded: True once the initial GET /api/favourites request has settled
 *   (succeeded or failed), preventing a one-frame empty-state flash before
 *   App.jsx starts loading on refresh.
 * - error: Error message if loading favourites fails, or "" when there is no error.
 * - reloadCount: Incremented by retryFavourites() to re-trigger the fetch effect
 *   in App.jsx when the user clicks "Try Again" after an error.
 */
const initialState = {
  userId: null,
  items: [],
  loading: false,
  loaded: false,
  error: "",
  reloadCount: 0,
};

/**
 * Redux Toolkit slice for favourites state ("favourites").
 *
 * Components handle API requests and dispatch these synchronous actions so
 * the shared list, loading flag, and error message stay in sync across pages.
 */
const favouritesSlice = createSlice({
  name: "favourites",
  initialState,
  reducers: {
    // Mark favourites as loading before GET /api/favourites starts and clear any previous error
    setFavouritesLoading: function (state) {
      state.loading = true;
      state.error = "";
    },
    // Replace the list of favourite homes with the array fetched from /api/favourites
    // and clear loading/error now that the latest list has arrived
    setFavourites: function (state, action) {
      state.items = action.payload;
      state.loading = false;
      state.loaded = true;
      state.error = "";
    },
    // Record a fetch error and stop the loading indicator so the UI can show feedback
    setFavouritesError: function (state, action) {
      state.loading = false;
      state.loaded = true;
      state.error = action.payload;
    },
    // Trigger a fresh GET /api/favourites request from App.jsx after a load failure
    retryFavourites: function (state) {
      state.loading = true;
      state.error = "";
      state.reloadCount += 1;
    },
    // A home can be saved from different pages. Compare MongoDB IDs because
    // separate requests can return different objects for the same home.
    addFavouriteItem: function (state, action) {
      const home = action.payload;
      const alreadySaved = state.items.some((item) => item._id === home._id);
      if (!alreadySaved) {
        state.items.push(home);
      }
    },
    // Remove a single home from state.items by its _id after DELETE /api/favourites/:homeId
    removeFavouriteItem: function (state, action) {
      state.items = state.items.filter((home) => home._id !== action.payload);
    },
  },
});

// Share the list and fetch-status actions with App, the Favourites page, and the heart buttons.
export const {
  setFavouritesLoading,
  setFavourites,
  setFavouritesError,
  retryFavourites,
  addFavouriteItem,
  removeFavouriteItem,
} = favouritesSlice.actions;

// Redux passes every dispatched action to this reducer, including auth actions.
export default function favouritesReducer(state, action) {
  // Logout and failed session checks both dispatch clearAuth. Reset only the
  // local list so the next user cannot see the previous user's saved homes.
  if (clearAuth.match(action)) {
    return initialState;
  }

  // If a user signs into a different account (guest or host) directly via
  // /login without logging out first, reset the slice immediately so the
  // previous user's saved homes never carry over to the new session.
  if (setAuth.match(action)) {
    const nextUser = action.payload?.isLoggedIn ? action.payload?.user : null;
    const nextUserId = nextUser?._id || null;

    if (!state || state.userId !== nextUserId) {
      return {
        ...initialState,
        userId: nextUserId,
      };
    }
  }

  // Let the generated slice reducer handle initialization, loading, adding and removing favourites. It keeps the current state for unrelated actions.
  return favouritesSlice.reducer(state, action);
}
