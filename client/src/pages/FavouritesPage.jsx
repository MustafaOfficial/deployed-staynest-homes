import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import HomeCard from "../components/HomeCard.jsx";
import {
  removeFavouriteItem,
  retryFavourites,
} from "../store/favouritesSlice.js";
import styles from "./FavouritesPage.module.css";
import listStyles from "./HomeListPage.module.css";

/**
 * FavouritesPage — `/favourites` page (protected by ProtectedRoute).
 *
 * Reads the shared favourites list, loading flag, and load error from Redux
 * (populated by App.jsx after login or session restoration) instead of
 * fetching again on mount, and lets the user remove a home immediately via
 * `DELETE /api/favourites/:homeId`.
 */
function FavouritesPage() {
  const dispatch = useDispatch();

  // Read shared favourites list and fetch status from Redux
  const favourites = useSelector((state) => state.favourites.items);
  const loading = useSelector((state) => state.favourites.loading);
  const loaded = useSelector((state) => state.favourites.loaded);
  const loadError = useSelector((state) => state.favourites.error);
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  // Prevent a one-frame empty-state flash on browser refresh before App.jsx's
  // effect dispatches setFavouritesLoading() for the restored user session (guest or host).
  const isLoading = loading || (!loaded && isLoggedIn && !loadError);

  // Local UI state for removing an individual favourite card
  const [removingId, setRemovingId] = useState(null);
  const [removeError, setRemoveError] = useState("");

  // Remove a home on the backend first, then drop it from Redux state so the card disappears immediately
  async function handleRemove(homeId) {
    // Guard against duplicate clicks while the DELETE request is in flight
    if (removingId === homeId) {
      return;
    }

    setRemovingId(homeId);
    setRemoveError("");

    try {
      const res = await fetch("/api/favourites/" + homeId, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setRemoveError(data.message || "Could not remove home from favourites.");
        return;
      }

      dispatch(removeFavouriteItem(homeId));
    } catch {
      setRemoveError("Could not remove home from favourites.");
    } finally {
      setRemovingId(null);
    }
  }

  if (isLoading) {
    return (
      <main className={listStyles.main}>
        <p className={listStyles.statusText}>Loading...</p>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className={listStyles.main}>
        {/* Offer a Try Again button that re-triggers App.jsx's favourites fetch */}
        <div className={styles.errorState} role="alert">
          <p className={listStyles.errorText}>{loadError}</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={() => dispatch(retryFavourites())}
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className={listStyles.main}>
      {/* Section header with title and dynamic favourite count badge */}
      <div className={listStyles.header}>
        <h1 className={listStyles.title}>Here are your Favourites</h1>
        <span className={listStyles.countBadge}>
          {favourites.length} {favourites.length === 1 ? "Home" : "Homes"}
        </span>
      </div>

      {/* Show removal errors above the grid so the saved list remains visible */}
      {removeError && (
        <p className={styles.removeError} role="alert">
          {removeError}
        </p>
      )}

      {/* Render the responsive HomeCard grid with Remove buttons, or the empty state */}
      {favourites.length > 0 ? (
        <div className={listStyles.grid}>
          {favourites.map((home) => (
            <HomeCard key={home._id} home={home}>
              <button
                type="button"
                className={styles.removeButton}
                onClick={() => handleRemove(home._id)}
                disabled={removingId === home._id}
              >
                <svg
                  className={styles.removeIcon}
                  fill="none"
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
                {removingId === home._id ? "Removing..." : "Remove"}
              </button>
            </HomeCard>
          ))}
        </div>
      ) : (
        <div className={listStyles.emptyState}>
          <p className={listStyles.emptyText}>
            No homes marked as favourite yet.
          </p>
        </div>
      )}
    </main>
  );
}

export default FavouritesPage;
