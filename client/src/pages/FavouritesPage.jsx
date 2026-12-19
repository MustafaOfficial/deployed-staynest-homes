import { fetchApi } from "../api.js";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import HomeCard from "../components/HomeCard.jsx";
import {
  removeFavouriteItem,
  setFavourites,
} from "../store/favouritesSlice.js";
import styles from "./FavouritesPage.module.css";
import listStyles from "./HomeListPage.module.css";

/**
 * FavouritesPage — `/favourites` page (protected by ProtectedRoute).
 *
 * Fetches the logged-in user's favourite homes from `/api/favourites` on mount,
 * stores them in Redux (`state.favourites.items`), and lets the user remove a home
 * immediately via `DELETE /api/favourites/:homeId`.
 */
function FavouritesPage() {
  const dispatch = useDispatch();
  // Read the current list of favourite homes from the Redux favourites slice
  const favourites = useSelector((state) => state.favourites.items);

  // Local UI state for initial fetch loading and error feedback
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadFavourites() {
      try {
        const res = await fetchApi("/api/favourites");
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || "Could not load favourites.");
          return;
        }

        // Save the populated homes array into Redux
        dispatch(setFavourites(data.homes));
      } catch {
        setError("Could not load favourites.");
      } finally {
        setLoading(false);
      }
    }

    loadFavourites();
  }, [dispatch]);

  // Remove a home on the backend first, then drop it from Redux state so the card disappears immediately
  async function handleRemove(homeId) {
    try {
      const res = await fetchApi("/api/favourites/" + homeId, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not remove home from favourites.");
        return;
      }

      dispatch(removeFavouriteItem(homeId));
    } catch {
      setError("Could not remove home from favourites.");
    }
  }

  if (loading) {
    return (
      <main className={listStyles.main}>
        <p className={listStyles.statusText}>Loading...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className={listStyles.main}>
        <p className={listStyles.errorText}>{error}</p>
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

      {/* Render the responsive HomeCard grid with Remove buttons, or the empty state */}
      {favourites.length > 0 ? (
        <div className={listStyles.grid}>
          {favourites.map((home) => (
            <HomeCard key={home._id} home={home}>
              <button
                type="button"
                className={styles.removeButton}
                onClick={() => handleRemove(home._id)}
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
                Remove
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
