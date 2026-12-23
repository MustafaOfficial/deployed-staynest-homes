import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
// Shared fetch helpers: throw an Error carrying .status on non-2xx responses
import { apiGet, apiPatch } from "../api.js";
// Shared date formatters, UTC "today" helper, and fixed 2:00 PM / 11:00 AM house rule
import {
  CHECK_IN_TIME,
  CHECK_OUT_TIME,
  formatLongDate,
  todayUtcString,
} from "../utils/bookingDates.js";
import styles from "./BookingsPage.module.css";

// Default photo used when a home has no photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80";

/**
 * BookingsPage — `/bookings` page (protected by ProtectedRoute).
 *
 * Loads the logged-in user's reservations from `GET /api/bookings`, groups them
 * into Upcoming, Past, and Cancelled, displays each stay's Arrive/Leave details
 * and frozen price breakdown, and lets guests soft-cancel upcoming stays before
 * check-in via `PATCH /api/bookings/:bookingId/cancel`.
 */
function BookingsPage() {
  const navigate = useNavigate();

  // Bookings array returned by GET /api/bookings (with `home` populated)
  const [bookings, setBookings] = useState([]);
  // Loading and error state for the initial fetch
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Bumped by the "Try Again" button to re-run the fetch effect
  const [reloadCount, setReloadCount] = useState(0);

  // Tracks which booking ID is currently being cancelled so duplicate clicks are ignored
  const [cancellingId, setCancellingId] = useState(null);
  // Error banner shown if a cancel request fails
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    // Prevents updating state if the user leaves the page before fetch resolves
    let ignore = false;

    async function loadBookings() {
      setLoading(true);
      setError("");

      try {
        const data = await apiGet("/api/bookings");
        if (!ignore) {
          setBookings(data.bookings || []);
        }
      } catch (err) {
        if (ignore) return;

        // If the session expired while navigating here, send the user to log in
        if (err.status === 401) {
          navigate("/login", { replace: true });
          return;
        }

        setError(err.message || "Could not load your bookings.");
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadBookings();

    return () => {
      ignore = true;
    };
  }, [reloadCount, navigate]);

  /**
   * Soft-cancels a booking via PATCH /api/bookings/:bookingId/cancel.
   *
   * Important: the cancel endpoint returns `data.booking` WITHOUT `home` populated
   * (its `home` field is just an ObjectId). Instead of replacing the whole booking
   * object in state, we update only `status` so the card keeps its home name,
   * photo, and location when it moves to the Cancelled section.
   */
  async function handleCancel(bookingId) {
    // Guard against duplicate clicks while this booking is already being cancelled
    if (cancellingId === bookingId) {
      return;
    }

    const confirmed = window.confirm(
      "Cancel this booking? The dates will become available for other guests.",
    );
    if (!confirmed) {
      return;
    }

    setCancellingId(bookingId);
    setCancelError("");

    try {
      await apiPatch(`/api/bookings/${bookingId}/cancel`);

      setBookings((prev) =>
        prev.map((booking) =>
          booking._id === bookingId
            ? { ...booking, status: "cancelled" }
            : booking,
        ),
      );
    } catch (err) {
      if (err.status === 401) {
        navigate("/login");
        return;
      }

      setCancelError(
        err.message || "Could not cancel booking. Please try again.",
      );
    } finally {
      setCancellingId(null);
    }
  }

  // Compare YYYY-MM-DD strings against today in UTC to match the server's rules
  const todayUtc = todayUtcString();

  // Cancelled bookings stay in descending check-in order (as returned by the API)
  const cancelledBookings = bookings.filter(
    (booking) => booking.status === "cancelled",
  );

  // Upcoming includes stays that haven't checked out yet (sorted soonest check-in first)
  const upcomingBookings = bookings
    .filter(
      (booking) =>
        booking.status === "confirmed" &&
        booking.checkOut.slice(0, 10) > todayUtc,
    )
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  // Past includes confirmed stays whose check-out date is today or earlier (newest first)
  const pastBookings = bookings.filter(
    (booking) =>
      booking.status === "confirmed" &&
      booking.checkOut.slice(0, 10) <= todayUtc,
  );

  // Renders one booking card for the given group ("upcoming", "past", or "cancelled")
  function renderBookingCard(booking, group) {
    // Guard in case a populated home document is ever missing
    const home = booking.home;
    const checkInStr = booking.checkIn.slice(0, 10);

    // Matches the server rule in cancelBooking: only confirmed stays before check-in
    const canCancel = booking.status === "confirmed" && checkInStr > todayUtc;

    let badgeLabel = "Confirmed";
    let badgeClass = styles.badgeConfirmed;
    if (group === "past") {
      badgeLabel = "Past";
      badgeClass = styles.badgePast;
    } else if (group === "cancelled") {
      badgeLabel = "Cancelled";
      badgeClass = styles.badgeCancelled;
    }

    return (
      <article
        key={booking._id}
        className={`${styles.card} ${group === "cancelled" ? styles.cancelledCard : ""}`}
      >
        <img
          src={home?.photoUrl || FALLBACK_IMAGE_URL}
          alt={home?.name || "Listing unavailable"}
          className={styles.thumbnail}
          onError={(e) => {
            // Clear onerror first so a broken fallback URL cannot loop forever
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE_URL;
          }}
        />

        <div className={styles.cardBody}>
          <div className={styles.cardTop}>
            <div>
              <h3 className={styles.homeTitle}>
                {home?._id ? (
                  <Link
                    to={`/home/${home._id}`}
                    className={styles.homeTitleLink}
                  >
                    {home.name}
                  </Link>
                ) : (
                  "Listing unavailable"
                )}
              </h3>
              {home?.location && (
                <p className={styles.location}>{home.location}</p>
              )}
            </div>

            <span className={`${styles.badge} ${badgeClass}`}>{badgeLabel}</span>
          </div>

          {/* Stay timing (fixed house rule) and frozen price saved at booking time */}
          <div className={styles.stayDetails}>
            <p>
              🟢 <strong>Arrive:</strong> {formatLongDate(booking.checkIn)}, from{" "}
              {CHECK_IN_TIME}
            </p>
            <p>
              🔴 <strong>Leave:</strong> {formatLongDate(booking.checkOut)}, by{" "}
              {CHECK_OUT_TIME}
            </p>
            <p className={styles.priceLine}>
              <strong>
                {booking.nights} {booking.nights === 1 ? "night" : "nights"}
              </strong>{" "}
              &times; ${booking.pricePerNight} ={" "}
              <strong>${booking.totalPrice}</strong>
            </p>
          </div>

          {/* Cancellation controls are only relevant for upcoming confirmed stays */}
          {group === "upcoming" && (
            <div className={styles.cardFooter}>
              {canCancel ? (
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => handleCancel(booking._id)}
                  disabled={cancellingId === booking._id}
                >
                  {cancellingId === booking._id
                    ? "Cancelling..."
                    : "Cancel booking"}
                </button>
              ) : (
                <span className={styles.cancelNote}>
                  Check-in date reached — cancellation is closed.
                </span>
              )}
            </div>
          )}
        </div>
      </article>
    );
  }

  if (loading) {
    return (
      <main className={styles.main}>
        <p className={styles.statusText}>Loading your bookings...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className={styles.main}>
        <div className={styles.errorBanner} role="alert">
          <p>{error}</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={() => setReloadCount((c) => c + 1)}
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <div className={styles.header}>
        <h1 className={styles.title}>Your Bookings</h1>
        <p className={styles.subtitle}>
          Manage your upcoming stays and reservations.
        </p>
      </div>

      {/* Show cancellation errors above the list so bookings remain visible */}
      {cancelError && (
        <p className={styles.errorBanner} role="alert">
          {cancelError}
        </p>
      )}

      {bookings.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyText}>
            You haven&apos;t booked any stays yet.
          </p>
          <Link to="/home" className={styles.browseLink}>
            Browse Homes
          </Link>
        </div>
      ) : (
        <>
          {upcomingBookings.length > 0 && (
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Upcoming</h2>
                <span className={styles.countBadge}>
                  {upcomingBookings.length}
                </span>
              </div>
              <div className={styles.list}>
                {upcomingBookings.map((booking) =>
                  renderBookingCard(booking, "upcoming"),
                )}
              </div>
            </section>
          )}

          {pastBookings.length > 0 && (
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Past</h2>
                <span className={styles.countBadge}>{pastBookings.length}</span>
              </div>
              <div className={styles.list}>
                {pastBookings.map((booking) =>
                  renderBookingCard(booking, "past"),
                )}
              </div>
            </section>
          )}

          {cancelledBookings.length > 0 && (
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>Cancelled</h2>
                <span className={styles.countBadge}>
                  {cancelledBookings.length}
                </span>
              </div>
              <div className={styles.list}>
                {cancelledBookings.map((booking) =>
                  renderBookingCard(booking, "cancelled"),
                )}
              </div>
            </section>
          )}
        </>
      )}

      {/* Footnote: general fixed check-in / check-out house rule */}
      <p className={styles.footnote}>
        You can enter the home from{" "}
        <strong>{CHECK_IN_TIME} on your check-in day</strong>.
        <br />
        You must leave the home by{" "}
        <strong>{CHECK_OUT_TIME} on your check-out day</strong>.
      </p>
    </main>
  );
}

export default BookingsPage;
