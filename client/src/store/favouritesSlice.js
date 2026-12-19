import { createSlice } from "@reduxjs/toolkit";

/**
 * Initial favourites state shared across the app.
 *
 * - items: Array of home objects that the logged-in user has saved to their
 *   favourites list (returned by GET /api/favourites).
 */
const initialState = {
  items: [],
};

/**
 * Redux Toolkit slice for favourites state ("favourites").
 *
 * Uses plain synchronous reducers (`setFavourites` and `removeFavouriteItem`) instead of async thunks. Pages call `fetch()` directly and dispatch one of
 * these actions with the result.
 */
const favouritesSlice = createSlice({
  name: "favourites",
  initialState,
  extraReducers: (builder) =>
    builder
      .addCase("auth/clearAuth", () => initialState)
      .addCase("auth/setAuth", () => initialState),
  reducers: {
    addFavouriteItem(state, { payload }) {
      if (!state.items.some((h) => h._id === payload._id))
        state.items.push(payload);
    },
    // Replace the list of favourite homes with the array fetched from /api/favourites
    setFavourites: function (state, action) {
      state.items = action.payload;
    },
    // Remove a single home from state.items by its _id after DELETE /api/favourites/:homeId
    removeFavouriteItem: function (state, action) {
      state.items = state.items.filter((home) => home._id !== action.payload);
    },
  },
});

// Export action creators so FavouritesPage can dispatch them
export const { addFavouriteItem, setFavourites, removeFavouriteItem } =
  favouritesSlice.actions;

// Export the reducer so store.js can mount it under `favourites`
export default favouritesSlice.reducer;
