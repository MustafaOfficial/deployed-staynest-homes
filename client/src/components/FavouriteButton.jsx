import { fetchApi } from "../api.js";
import { useState } from "react";
import { addFavouriteItem } from "../store/favouritesSlice";
import { useDispatch, useSelector } from "react-redux";
import styles from "./FavouriteButton.module.css";

/**
 * FavouriteButton — renders a heart "Favorite" button for logged-in guests only.
 *
 * Mirrors the visibility rule from `views/partials/favoritesButton.ejs`:
 * if the visitor is logged out or logged in as a host, it returns null.
 * Clicking it sends POST /api/favourites with `{ homeId: home._id }`.
 */
function FavouriteButton({ home }) {
  // Read login state and role from Redux auth slice
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const role = useSelector((state) => state.auth.user?.role);

  // Track request progress and whether the home was just saved
  const [saving, setSaving] = useState(false);
  const dispatch = useDispatch();
  const saved = useSelector((s) =>
    s.favourites.items.some((h) => h._id === home._id),
  );
  const [failed, setFailed] = useState(false);

  // Only logged-in guests can add homes to favourites
  if (!isLoggedIn || role !== "guest") {
    return null;
  }

  async function handleAddFavourite() {
    setSaving(true);
    try {
      const res = await fetchApi("/api/favourites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeId: home._id }),
      });

      if (res.ok) {
        dispatch(addFavouriteItem(home));
        setFailed(false);
      } else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      className={styles.button}
      title="Add to Favorites"
      onClick={handleAddFavourite}
      disabled={saving || saved}
    >
      <svg
        className={styles.icon}
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </svg>
      {saving
        ? "Saving..."
        : saved
          ? "Favorited"
          : failed
            ? "Retry"
            : "Favorite"}
    </button>
  );
}

export default FavouriteButton;
