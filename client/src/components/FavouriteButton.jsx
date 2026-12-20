import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addFavouriteItem,
  removeFavouriteItem,
} from "../store/favouritesSlice.js";
import styles from "./FavouriteButton.module.css";

/**
 * FavouriteButton — renders a heart toggle button for any logged-in user (guest or host).
 *
 * If the visitor is logged out, it returns null.
 * Clicking it toggles the home in/out of favourites:
 * - When unsaved: sends POST /api/favourites with `{ homeId: home._id }`.
 * - When saved: sends DELETE /api/favourites/:homeId.
 * Saved state is derived from Redux so all pages stay in sync.
 */
function FavouriteButton({ home }) {
  const dispatch = useDispatch();

  // Read login state from Redux auth slice
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  // Derive saved state from the shared Redux favourites list so all pages
  // (homepage, details, and favourites) stay in sync after navigation/refresh
  const saved = useSelector((state) =>
    state.favourites.items.some((item) => item._id === home._id),
  );

  // Track whether an add or remove request is currently in flight, plus any error message
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  // Only logged-in users (guests or hosts) can add or remove homes in favourites
  if (!isLoggedIn) {
    return null;
  }

  async function handleToggleFavourite() {
    // Guard against duplicate submissions while a request is already in flight
    if (pending) {
      return;
    }

    // Disable the button while the add/remove request is in flight
    setPending(true);
    setError("");

    try {
      if (saved) {
        // Already saved: remove the home from the user's favourites on the server
        const res = await fetch("/api/favourites/" + home._id, {
          method: "DELETE",
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.message || "Could not remove favourite.");
          return;
        }

        // Remove the home from Redux so every heart button and FavouritesPage update immediately
        dispatch(removeFavouriteItem(home._id));
      } else {
        // Not saved yet: add the home to the user's favourites on the server
        const res = await fetch("/api/favourites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ homeId: home._id }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.message || "Could not save favourite.");
          return;
        }

        // Add the saved home to Redux so every heart button and FavouritesPage update immediately
        dispatch(addFavouriteItem(home));
      }
    } catch {
      // Network failure or unexpected error during save or remove
      setError(
        saved ? "Could not remove favourite." : "Could not save favourite.",
      );
    } finally {
      setPending(false);
    }
  }

  // Show direction-specific progress text while toggling, or the resting toggle label
  const buttonLabel = pending
    ? saved
      ? "Removing..."
      : "Saving..."
    : saved
      ? "Favorited"
      : "Favorite";

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={
          saved ? `${styles.button} ${styles.buttonSaved}` : styles.button
        }
        aria-pressed={saved}
        title={saved ? "Remove from Favorites" : "Add to Favorites"}
        onClick={handleToggleFavourite}
        disabled={pending}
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
        {buttonLabel}
      </button>

      {/* Show inline error feedback below the button if saving or removing fails */}
      {error && (
        <p className={styles.errorText} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default FavouriteButton;
