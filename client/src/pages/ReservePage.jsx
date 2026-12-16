import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import styles from "./ReservePage.module.css";

// Default house photo used when a home has an empty photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80";

/**
 * ReservePage — `/reserve/:homeId` page showing a summary of the selected home
 * and links to view bookings or browse more homes.
 */
function ReservePage() {
  // Read the dynamic :homeId segment from the URL
  const { homeId } = useParams();
  const navigate = useNavigate();

  // Selected home document returned by /api/homes/:homeId ({ home: {...} })
  const [home, setHome] = useState(null);
  // True while the fetch for this homeId is in flight
  const [loading, setLoading] = useState(true);
  // Holds a user-friendly error message if the request fails
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadHome() {
      // Reset state when homeId changes so navigating between homes starts clean
      setLoading(true);
      setError("");

      try {
        const res = await fetch("/api/homes/" + homeId);

        // If the home doesn't exist (or the ID is invalid), redirect to /home
        if (res.status === 404) {
          navigate("/home", { replace: true });
          return;
        }

        const data = await res.json();

        // Handle other non-2xx responses
        if (!res.ok) {
          setError(data.message || "Could not load home for reservation.");
          return;
        }

        setHome(data.home);
      } catch {
        // Network failure or invalid JSON response
        setError("Could not load home for reservation.");
      } finally {
        setLoading(false);
      }
    }

    loadHome();
  }, [homeId, navigate]);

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

  // Covers the brief render while navigating away on a 404
  if (!home) {
    return null;
  }

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        {/* Back link to the home detail page */}
        <Link to={`/home/${home._id}`} className={styles.backLink}>
          &larr; Back to Home
        </Link>

        {/* Page heading and location/price summary */}
        <h1 className={styles.title}>Reserve {home.name}</h1>
        <p className={styles.subtitle}>
          {home.location} &middot; ${home.price} / night
        </p>

        {/* Compact home preview card */}
        <div className={styles.summaryCard}>
          <img
            src={home.photoUrl || FALLBACK_IMAGE_URL}
            alt={home.name}
            className={styles.thumbnail}
            onError={(e) => {
              // Clear onerror first so a failing fallback image cannot trigger an infinite loop
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_IMAGE_URL;
            }}
          />
          <div>
            <h2 className={styles.summaryTitle}>{home.name}</h2>
            <p className={styles.summaryLocation}>{home.location}</p>
            <p className={styles.summaryPrice}>${home.price} / night</p>
          </div>
        </div>

        {/* Navigation actions */}
        <div className={styles.actions}>
          <Link to="/bookings" className={styles.primaryButton}>
            View Bookings
          </Link>
          <Link to="/home" className={styles.secondaryButton}>
            Browse More
          </Link>
        </div>
      </div>
    </main>
  );
}

export default ReservePage;
