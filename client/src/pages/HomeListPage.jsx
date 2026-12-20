import { useEffect, useState } from "react";
import FavouriteButton from "../components/FavouriteButton.jsx";
import HomeCard from "../components/HomeCard.jsx";
import styles from "./HomeListPage.module.css";

/**
 * HomeListPage — public `/home` page that fetches and displays all registered homes
 * in a responsive 1 / 2 / 3 column grid, along with a count badge and empty state.
 */
function HomeListPage() {
  // Homes array returned by /api/homes ({ homes: [...] })
  const [homes, setHomes] = useState([]);
  // True while the initial fetch is in flight
  const [loading, setLoading] = useState(true);
  // Holds a user-friendly error message if the request fails
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHomes() {
      try {
        const res = await fetch("/api/homes");
        const data = await res.json();

        // Check HTTP status; Express returns { message } on errors
        if (!res.ok) {
          setError(data.message || "Could not load homes.");
          return;
        }

        setHomes(data.homes);
      } catch {
        // Network failure or invalid JSON response
        setError("Could not load homes.");
      } finally {
        // Always stop the loading indicator once the request finishes
        setLoading(false);
      }
    }

    loadHomes();
  }, []);

  if (loading) {
    return (
      <main className={styles.main}>
        <p className={styles.statusText}>Loading...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className={styles.main}>
        <p className={styles.errorText}>{error}</p>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      {/* Section header with title and dynamic home count badge */}
      <div className={styles.header}>
        <h1 className={styles.title}>Registered Homes</h1>
        <span className={styles.countBadge}>
          {homes.length} {homes.length === 1 ? "Home" : "Homes"}
        </span>
      </div>

      {/* Render the responsive HomeCard grid or the empty-state box */}
      {homes.length > 0 ? (
        <div className={styles.grid}>
          {homes.map((home) => (
            <HomeCard key={home._id} home={home}>
              {/* Shown for any logged-in user (guest or host); FavouriteButton returns null when logged out */}
              <FavouriteButton home={home} />
            </HomeCard>
          ))}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>No homes registered yet.</p>
        </div>
      )}
    </main>
  );
}

export default HomeListPage;
