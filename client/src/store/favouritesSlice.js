import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiGet } from "../api.js";
import { setAuth, clearAuth } from "./authSlice.js";

// Ignore a slow response if a save, removal or account change overtook it.
const initialState = { items: [], userId: null, requestId: null, error: null };
export const loadFavourites = createAsyncThunk(
  "favourites/load",
  async (_, { signal }) => (await apiGet("/api/favourites", signal)).homes,
);

const favouritesSlice = createSlice({
  name: "favourites",
  initialState,
  reducers: {
    addFavouriteItem(state, { payload: { userId, home } }) {
      if (state.userId !== userId) return;
      state.requestId = null;
      if (!state.items.some((h) => h._id === home._id)) state.items.push(home);
    },
    removeFavouriteItem(state, { payload: { userId, homeId } }) {
      if (state.userId !== userId) return;
      state.requestId = null;
      state.items = state.items.filter((h) => h._id !== homeId);
    },
  },
  extraReducers: (builder) =>
    builder
      .addCase(clearAuth, () => initialState)
      .addCase(setAuth, (_, action) => ({
        ...initialState,
        userId: action.payload.user?._id ?? null,
      }))
      .addCase(loadFavourites.pending, (state, action) => {
        state.requestId = action.meta.requestId;
        state.error = null;
      })
      .addCase(loadFavourites.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.requestId = null;
        state.items = action.payload;
      })
      .addCase(loadFavourites.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.requestId = null;
        if (!action.meta.aborted) state.error = action.error.message;
      }),
});
export const { addFavouriteItem, removeFavouriteItem } =
  favouritesSlice.actions;
export default favouritesSlice.reducer;
