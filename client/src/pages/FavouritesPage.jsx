import { apiDelete } from "../api.js";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import HomeCard from "../components/HomeCard.jsx";
import {
  removeFavouriteItem,
  loadFavourites,
} from "../store/favouritesSlice.js";
import styles from "./FavouritesPage.module.css";
import listStyles from "./HomeListPage.module.css";

/**
 * FavouritesPage — `/favourites` page (protected by ProtectedRoute).
 *
 * Reads the favourite homes loaded by App from `/api/favourites`,
 * and lets the user remove a home
 * immediately via `DELETE /api/favourites/:homeId`.
 */
function FavouritesPage() {
  const dispatch = useDispatch();
  // Read the current list of favourite homes from the Redux favourites slice
  const favourites = useSelector((state) => state.favourites.items);

  const { userId, error, requestId } = useSelector((state) => state.favourites);
  const [failure, setFailure] = useState("");
  const [removing, setRemoving] = useState(null);
  async function handleRemove(homeId) {
    setFailure("");
    setRemoving(homeId);
    try {
      await apiDelete("/api/favourites/" + homeId);
      dispatch(removeFavouriteItem({ userId, homeId }));
    } catch (err) {
      setFailure(err.message);
    } finally {
      setRemoving(null);
    }
  }
  if (requestId && !favourites.length)
    return <main className={listStyles.main}>Loading favourites…</main>;
  return (
    <main className={listStyles.main}>
      {failure && <p role="alert">{failure}</p>}
      {error && (
        <div className="tools" role="alert">
          {error}
          <button onClick={() => dispatch(loadFavourites())}>Retry</button>
        </div>
      )}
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
                disabled={!!removing}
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
          <p hidden={Boolean(error)} className={listStyles.emptyText}>
            No homes marked as favourite yet.
          </p>
        </div>
      )}
    </main>
  );
}

export default FavouritesPage;
