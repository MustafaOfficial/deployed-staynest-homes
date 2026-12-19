import { fetchApi } from "../api.js";
import { useSearchParams } from "react-router-dom";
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

  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    async function loadHomes() {
      try {
        const res = await fetchApi("/api/homes?" + params, {
          signal: controller.signal,
        });
        const data = await res.json();

        // Check HTTP status; Express returns { message } on errors
        if (!res.ok) {
          setError(data.message || "Could not load homes.");
          return;
        }

        setError("");
        setMeta(data);
        setHomes(data.homes);
      } catch {
        if (controller.signal.aborted) return;
        // Network failure or invalid JSON response
        setError("Could not load homes.");
      } finally {
        // Always stop the loading indicator once the request finishes
        setLoading(false);
      }
    }

    loadHomes();
    return () => controller.abort();
  }, [params]);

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
          {meta.total} {meta.total === 1 ? "Home" : "Homes"}
        </span>
      </div>

      {/* Render the responsive HomeCard grid or the empty-state box */}
      <form
        className="tools"
        key={params.toString()}
        onSubmit={(e) => {
          e.preventDefault();
          setParams(new URLSearchParams(new FormData(e.currentTarget)));
        }}
      >
        <input
          name="q"
          aria-label="Name or location"
          defaultValue={params.get("q") || ""}
          placeholder="Name or location"
        />
        <input
          name="max"
          type="number"
          step=".01"
          min=".01"
          aria-label="Maximum price"
          defaultValue={params.get("max") || ""}
          placeholder="Max $ per night"
        />
        <button>Search</button>
        <button type="button" onClick={() => setParams({})}>
          Reset
        </button>
      </form>
      {homes.length > 0 ? (
        <div className={styles.grid}>
          {homes.map((home) => (
            <HomeCard key={home._id} home={home}>
              {/* Shown only for logged-in guests; FavouriteButton returns null otherwise */}
              <FavouriteButton home={home} />
            </HomeCard>
          ))}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <p className={styles.emptyText}>No homes registered yet.</p>
        </div>
      )}
      {meta.pages > 1 && (
        <div className="tools">
          {[-1, 1].map((d) => (
            <button
              key={d}
              disabled={meta.page + d < 1 || meta.page + d > meta.pages}
              onClick={() =>
                setParams({
                  ...Object.fromEntries(params),
                  page: meta.page + d,
                })
              }
            >
              {d < 0 ? "Previous" : "Next"}
            </button>
          ))}{" "}
          Page {meta.page} of {meta.pages}
        </div>
      )}
    </main>
  );
}

export default HomeListPage;
