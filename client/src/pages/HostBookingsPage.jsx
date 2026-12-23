import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
// Shared fetch helper: throws an Error carrying .status on non-2xx responses
import { apiGet } from "../api.js";
// Shared date formatters, UTC "today" helper, and fixed 2:00 PM / 11:00 AM house rule
import {
  CHECK_IN_TIME,
  CHECK_OUT_TIME,
  formatLongDate,
  todayUtcString,
} from "../utils/bookingDates.js";
// Reuse the guest BookingsPage CSS Module so both pages share the exact same layout and badges
import styles from "./BookingsPage.module.css";

// Default photo used when a home has no photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80";

/**
 * HostBookingsPage — `/host/bookings` page (protected by HostRoute).
 *
 * Loads reservations made for homes owned by the logged-in host from
 * `GET /api/host/bookings`, groups them into Upcoming, Past, and Cancelled,
 * and shows each guest's name, Arrive/Leave timing, and frozen booking price.
 * Hosts do not cancel bookings here — only the booking's guest can cancel.
 */
function HostBookingsPage() {
  const navigate = useNavigate();

  // Bookings returned by GET /api/host/bookings (with `home` and `guest` populated)
  const [bookings, setBookings] = useState([]);
  // Loading and error state for the fetch
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Bumped by the "Try Again" button to re-run the fetch effect
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    // Prevents updating state if the user leaves the page before fetch resolves
    let ignore = false;

    async function loadHostBookings() {
      setLoading(true);
      setError("");

      try {
        const data = await apiGet("/api/host/bookings");
        if (!ignore) {
          setBookings(data.bookings || []);
        }
      } catch (err) {
        if (ignore) return;

        // If the session expired while navigating here, redirect to login
        if (err.status === 401) {
          navigate("/login", { replace: true });
          return;
        }

        setError(err.message || "Could not load bookings for your homes.");
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadHostBookings();

    return () => {
      ignore = true;
    };
  }, [reloadCount, navigate]);

  // Compare YYYY-MM-DD strings against today in UTC to match the server's rules
  const todayUtc = todayUtcString();

  // Upcoming stays (check-out still in the future). The API already sorts by checkIn ascending,
  // so the soonest guest arrival naturally appears first.
  const upcomingBookings = bookings.filter(
    (booking) =>
      booking.status === "confirmed" &&
      booking.checkOut.slice(0, 10) > todayUtc,
  );

  // Past confirmed stays whose check-out date is today or earlier (most recent first)
  const pastBookings = bookings
    .filter(
      (booking) =>
        booking.status === "confirmed" &&
        booking.checkOut.slice(0, 10) <= todayUtc,
    )
    .sort((a, b) => b.checkIn.localeCompare(a.checkIn));

  // Soft-cancelled bookings (most recent check-in date first)
  const cancelledBookings = bookings
    .filter((booking) => booking.status === "cancelled")
    .sort((a, b) => b.checkIn.localeCompare(a.checkIn));

  // Renders one host booking card for the given group ("upcoming", "past", or "cancelled")
  function renderBookingCard(booking, group) {
    // Guard in case a populated home or guest document is ever missing
    const home = booking.home;
    const guestName = booking.guest
      ? `${booking.guest.firstName || ""} ${booking.guest.lastName || ""}`.trim() ||
        "Guest"
      : "Guest";
    // Extract guest contact fields safely (older accounts may not have a phone yet)
    const guestPhone = booking.guest?.phone || "";
    const guestEmail = booking.guest?.email || "";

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

          {/* Guest name and contact info so the host can reach the guest directly */}
          <div className={styles.guestInfo}>
            <p className={styles.guestLine}>
              <strong>Guest:</strong> {guestName}
            </p>
            <div className={styles.guestContactRow}>
              <span className={styles.guestContactItem}>
                <strong>Phone:</strong>{" "}
                {guestPhone ? (
                  <a
                    href={`tel:${guestPhone}`}
                    className={styles.contactLink}
                  >
                    {guestPhone}
                  </a>
                ) : (
                  <span className={styles.contactFallback}>Not provided</span>
                )}
              </span>

              <span className={styles.guestContactItem}>
                <strong>Email:</strong>{" "}
                {guestEmail ? (
                  <a
                    href={`mailto:${guestEmail}`}
                    className={styles.contactLink}
                  >
                    {guestEmail}
                  </a>
                ) : (
                  <span className={styles.contactFallback}>Not provided</span>
                )}
              </span>
            </div>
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
        </div>
      </article>
    );
  }

  if (loading) {
    return (
      <main className={styles.main}>
        <p className={styles.statusText}>
          Loading bookings for your homes...
        </p>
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
        <h1 className={styles.title}>Bookings for My Homes</h1>
        <p className={styles.subtitle}>
          View upcoming, past, and cancelled reservations across your listings.
        </p>
      </div>

      {bookings.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyText}>
            No one has booked your homes yet.
          </p>
          <Link to="/host/host-home-list" className={styles.browseLink}>
            View My Homes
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

export default HostBookingsPage;
