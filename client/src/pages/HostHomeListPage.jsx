import { fetchApi } from "../api.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import HomeCard from "../components/HomeCard.jsx";
import styles from "./HostHomeListPage.module.css";
import listStyles from "./HomeListPage.module.css";

/**
 * HostHomeListPage — `/host/host-home-list` page (protected by HostRoute).
 *
 * Fetches all host homes from `/api/host/homes` on mount and renders each one
 * in a HomeCard with Edit and Delete actions.
 */
function HostHomeListPage() {
  // Local state holds the host's homes list so deleted items can be removed directly
  const [homes, setHomes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHostHomes() {
      try {
        const res = await fetchApi("/api/host/homes");
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || "Could not load your homes.");
          return;
        }

        setHomes(data.homes);
      } catch {
        setError("Could not load your homes.");
      } finally {
        setLoading(false);
      }
    }

    loadHostHomes();
  }, []);

  // Confirm with the host, delete the home on the backend, and remove it from local state
  async function handleDelete(homeId) {
    if (!window.confirm("Delete this home?")) {
      return;
    }

    try {
      const res = await fetchApi("/api/host/homes/" + homeId, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Could not delete home.");
        return;
      }

      // Drop the deleted home from local state so the card disappears immediately
      setHomes((prevHomes) => prevHomes.filter((home) => home._id !== homeId));
    } catch {
      setError("Could not delete home.");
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
      {/* Show the Register Your Home CTA banner only when no homes exist yet */}
      {homes.length === 0 && (
        <div className={styles.ctaCard}>
          <h2 className={styles.ctaTitle}>Register Your Home</h2>
          <p className={styles.ctaText}>
            Join our community of hosts. Earn extra income and welcome travelers
            from around the world.
          </p>
          <Link to="/host/add-home" className={styles.ctaButton}>
            Add Home
          </Link>
        </div>
      )}

      {/* Section header with title and dynamic home count badge */}
      <div className={listStyles.header}>
        <h1 className={listStyles.title}>Registered Homes</h1>
        <span className={listStyles.countBadge}>
          {homes.length} {homes.length === 1 ? "Home" : "Homes"}
        </span>
      </div>

      {/* Render the responsive HomeCard grid with Edit links, or the empty state */}
      {homes.length > 0 ? (
        <div className={listStyles.grid}>
          {homes.map((home) => (
            <HomeCard key={home._id} home={home}>
              <Link
                to={"/host/edit-home/" + home._id}
                className={styles.editLink}
              >
                <svg
                  className={styles.actionIcon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Edit
              </Link>
              <button
                type="button"
                className={styles.deleteButton}
                onClick={() => handleDelete(home._id)}
              >
                <svg
                  className={styles.actionIcon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Delete
              </button>
            </HomeCard>
          ))}
        </div>
      ) : (
        <div className={listStyles.emptyState}>
          <p className={listStyles.emptyText}>No homes registered yet.</p>
        </div>
      )}
    </main>
  );
}

export default HostHomeListPage;
