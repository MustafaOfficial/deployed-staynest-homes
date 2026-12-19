import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { apiPost } from "../api";
import useHome from "../useHome";
import { Link } from "react-router-dom";
import styles from "./ReservePage.module.css";

// Default house photo used when a home has an empty photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80";

/**
 * ReservePage — `/reserve/:homeId` page showing a summary of the selected home
 * and links to view bookings or browse more homes.
 */
function ReservePage() {
  const { home, error } = useHome();
  const navigate = useNavigate();
  const guest = useSelector((s) => s.auth.user?.role === "guest");
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [arrival, start] = useState(""),
    [departure, end] = useState(""),
    [message, notify] = useState(""),
    [busy, pending] = useState(false);
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  async function book(e) {
    e.preventDefault();
    pending(true);
    try {
      await apiPost("/api/bookings", {
        homeId: home._id,
        arrival,
        departure,
        price: home.price,
      });
      navigate("/bookings");
    } catch (err) {
      notify(err.message);
    } finally {
      pending(false);
    }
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
              // Retry with the fallback only once.
              if (e.currentTarget.src === FALLBACK_IMAGE_URL) return;
              e.currentTarget.src = FALLBACK_IMAGE_URL;
            }}
          />
          <div>
            <h2 className={styles.summaryTitle}>{home.name}</h2>
            <p className={styles.summaryLocation}>{home.location}</p>
            <p className={styles.summaryPrice}>${home.price} / night</p>
          </div>
        </div>

        {guest ? (
          <>
            <form className="tools" onSubmit={book}>
              <label>
                Check-in{" "}
                <input
                  type="date"
                  required
                  min={today}
                  value={arrival}
                  onChange={(e) => start(e.target.value)}
                />
              </label>
              <label>
                Checkout{" "}
                <input
                  type="date"
                  required
                  min={arrival}
                  value={departure}
                  onChange={(e) => end(e.target.value)}
                />
              </label>
              <button disabled={busy || !(nights > 0)}>
                Confirm stay{" "}
                {nights > 0 && "$" + (nights * Number(home.price)).toFixed(2)}
              </button>
            </form>
            <p>
              Dates use UTC. Cancel before check-in. No payment is collected.
            </p>
            {home.unavailable.map((s) => (
              <p key={s.arrival}>
                Booked {s.arrival} – {s.departure}
              </p>
            ))}
            {message && <p role="alert">{message}</p>}
          </>
        ) : (
          <p>Sign in as a guest to book.</p>
        )}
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
