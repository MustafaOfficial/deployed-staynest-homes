import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import styles from "./ReservePage.module.css";
// Shared fetch helper: sends JSON and throws an Error (with .status) on non-2xx responses
import { apiPost } from "../api.js";
// Shared date helpers (formatting, nights count, input min values) and the fixed house-rule times
import {
  CHECK_IN_TIME,
  CHECK_OUT_TIME,
  addOneDay,
  countNights,
  formatLongDate,
  formatShortDate,
  todayString,
} from "../utils/bookingDates.js";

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

  // Selected dates as "YYYY-MM-DD" strings (the exact format <input type="date"> uses
  // and the format POST /api/bookings expects in Step 10). Empty string = not picked yet.
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  // Already-booked ranges from GET /api/homes/:homeId/booked-dates,
  // e.g. [{ checkIn: "2027-01-10", checkOut: "2027-01-13" }]
  const [bookedDates, setBookedDates] = useState([]);

  // True while POST /api/bookings is in flight (disables the button to stop double submits)
  const [submitting, setSubmitting] = useState(false);
  // Server error from the last confirm attempt (e.g. 400 invalid dates, 409 dates already booked)
  const [submitError, setSubmitError] = useState("");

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

  // Load the already-booked date ranges for this home so the guest can avoid them.
  // This is a separate effect so a failure here never blocks the main page from showing.
  useEffect(() => {
    // Ignore a slow response if the user has already moved to a different home
    let ignore = false;

    async function loadBookedDates() {
      try {
        const res = await fetch(`/api/homes/${homeId}/booked-dates`);
        if (!res.ok) return; // Not critical: the server still rejects clashes with 409
        const data = await res.json();
        if (!ignore) setBookedDates(data.bookedDates || []);
      } catch {
        // Network error: just show no list; booking is still protected on the server
      }
    }

    loadBookedDates();

    return () => {
      ignore = true;
    };
  }, [homeId]);

  // When check-in changes, clear check-out if it is no longer at least 1 night later,
  // so the form never holds an impossible range (e.g. leaving before arriving).
  function handleCheckInChange(e) {
    const value = e.target.value;
    setCheckIn(value);
    // Clear any old server error once the guest picks a different check-in date
    setSubmitError("");
    if (checkOut && value && checkOut <= value) {
      setCheckOut("");
    }
  }

  /**
   * Sends the reservation request to the server.
   * Only homeId, checkIn, and checkOut are sent — the server always computes
   * nights and totalPrice from the stored Home price.
   */
  async function handleConfirm() {
    setSubmitting(true);
    setSubmitError("");

    try {
      await apiPost("/api/bookings", { homeId, checkIn, checkOut });
      // Booking saved (201): send the user to Your Bookings (static until Step 11)
      navigate("/bookings");
    } catch (err) {
      if (err.status === 409) {
        // Another guest booked these dates after the page loaded: show the message
        // and refresh the already-booked list so the user can pick free dates
        setSubmitError(err.message);
        try {
          const res = await fetch(`/api/homes/${homeId}/booked-dates`);
          if (res.ok) setBookedDates((await res.json()).bookedDates || []);
        } catch {
          // Ignore refresh failure: the 409 message is already visible
        }
      } else if (err.status === 401) {
        // Session expired while on this page: redirect to login
        navigate("/login");
      } else {
        setSubmitError(err.message || "Could not create booking. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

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

  // Live estimate values, recalculated on every render as the dates change.
  // The server calculates the real total in Step 10; this is only a preview.
  const nights = countNights(checkIn, checkOut);
  const estimatedTotal = nights * home.price;

  // "YYYY-MM-DD" strings compare correctly as text, so this simple check finds a
  // clash using the same overlap rule as the server (start < other end AND end > other start).
  const clashesWithBooking =
    nights > 0 &&
    bookedDates.some(
      (range) => checkIn < range.checkOut && checkOut > range.checkIn,
    );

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

        {/* Date pickers: native inputs, no extra library */}
        <div className={styles.dateRow}>
          <label className={styles.dateLabel}>
            Check-in
            <input
              type="date"
              className={styles.dateInput}
              value={checkIn}
              // Block past days in the calendar (the server re-checks this)
              min={todayString()}
              onChange={handleCheckInChange}
            />
          </label>
          <label className={styles.dateLabel}>
            Check-out
            <input
              type="date"
              className={styles.dateInput}
              value={checkOut}
              // Check-out must be at least 1 day after check-in (minimum 1 night)
              min={checkIn ? addOneDay(checkIn) : addOneDay(todayString())}
              // Disabled until check-in is picked, so the order is always check-in first
              disabled={!checkIn}
              onChange={(e) => {
                setCheckOut(e.target.value);
                // Clear any old server error once the guest picks a different check-out date
                setSubmitError("");
              }}
            />
          </label>
        </div>

        {/* Already-booked ranges (native date inputs cannot grey these out) */}
        <div className={styles.bookedBox}>
          <p className={styles.bookedTitle}>Already booked</p>
          {bookedDates.length === 0 ? (
            <p className={styles.bookedEmpty}>No upcoming bookings. All dates are free.</p>
          ) : (
            <ul className={styles.bookedList}>
              {bookedDates.map((range) => (
                <li key={range.checkIn + range.checkOut}>
                  {formatShortDate(range.checkIn)} &rarr; {formatShortDate(range.checkOut)}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Arrive / Leave message + live estimate, shown only once a valid range is picked */}
        {nights > 0 && (
          <div className={styles.stayBox}>
            <p>
              🟢 <strong>Arrive:</strong> {formatLongDate(checkIn)}, from {CHECK_IN_TIME}
            </p>
            <p>
              🔴 <strong>Leave:</strong> {formatLongDate(checkOut)}, by {CHECK_OUT_TIME}
            </p>
            <p className={styles.estimate}>
              <strong>
                {nights} {nights === 1 ? "night" : "nights"}
              </strong>{" "}
              &times; ${home.price} = <strong>${estimatedTotal}</strong>
            </p>
          </div>
        )}

        {/* Friendly early warning; the server still makes the final decision with a 409 */}
        {clashesWithBooking && (
          <p className={styles.errorText}>
            These dates overlap an existing booking. Please choose different dates.
          </p>
        )}

        {/* Navigation actions */}
        {/* Server error returned when confirming (400 / 409 / network error) */}
        {submitError && <p className={styles.errorText}>{submitError}</p>}

        {/* Actions: submit the booking, or go back to browsing */}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={handleConfirm}
            // Disabled until a valid, non-clashing date range is selected or while submitting
            disabled={nights === 0 || clashesWithBooking || submitting}
          >
            {submitting ? "Booking..." : "Confirm booking"}
          </button>
          <Link to="/home" className={styles.secondaryButton}>
            Browse More
          </Link>
        </div>

        {/* Footnote: the general check-in / check-out house rule */}
        <p className={styles.footnote}>
          You can enter the home from <strong>{CHECK_IN_TIME} on your check-in day</strong>.
          <br />
          You must leave the home by <strong>{CHECK_OUT_TIME} on your check-out day</strong>.
        </p>
      </div>
    </main>
  );
}

export default ReservePage;
