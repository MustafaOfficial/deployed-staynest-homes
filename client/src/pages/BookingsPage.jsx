import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiDelete, apiPost } from "../api";
import styles from "./BookingsPage.module.css";

function Booking({ stay, today, refresh }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = "/api/bookings/" + stay._id;
  const upcoming = stay.arrival > today;
  const completed = stay.departure <= today;
  async function change(save) {
    setBusy(true);
    setError("");
    try {
      await save();
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  function review(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    change(() =>
      apiPost(path + "/review", {
        stars: Number(form.get("stars")),
        review: form.get("review"),
      }),
    );
  }
  return (
    <article className="stay">
      <div className={styles.heading}>
        <h2>
          <Link to={"/home/" + stay.homeId}>{stay.name}</Link>
        </h2>
        <span>
          {upcoming ? "Upcoming" : completed ? "Completed" : "In progress"}
        </span>
      </div>
      <p className={styles.dates}>
        <time>{stay.arrival}</time> – <time>{stay.departure}</time> ·{" "}
        <strong>${stay.total.toFixed(2)}</strong>
      </p>
      {error && <p role="alert">{error}</p>}
      {upcoming && (
        <button
          className={styles.cancel}
          disabled={busy}
          onClick={() =>
            window.confirm("Cancel your booking?") &&
            change(() => apiDelete(path))
          }
        >
          Cancel stay
        </button>
      )}
      {completed &&
        (stay.stars ? (
          <p className={styles.review}>
            {stay.stars} ★ {stay.review}
          </p>
        ) : (
          <form className={styles.feedback} onSubmit={review}>
            <label>
              Rating
              <select name="stars" required defaultValue="">
                <option value="" disabled>
                  Rate stay
                </option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option value={n} key={n}>
                    {n} ★
                  </option>
                ))}
              </select>
            </label>
            <label>
              Review
              <input
                required
                name="review"
                maxLength={800}
                placeholder="How was your stay?"
              />
            </label>
            <button className="primary" disabled={busy}>
              Publish review
            </button>
          </form>
        ))}
    </article>
  );
}

export default function BookingsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [revision, reload] = useState(0);
  function refresh() {
    setError("");
    reload((n) => n + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    apiGet("/api/bookings", controller.signal)
      .then(setData)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [revision]);
  return (
    <main className={styles.main}>
      <h1>Your Bookings</h1>
      {error && (
        <p role="alert">
          {error}{" "}
          <button className={styles.cancel} onClick={refresh}>
            Refresh
          </button>
        </p>
      )}
      {!data && !error && <p>Loading stays…</p>}
      {data?.bookings.length === 0 && (
        <div className="stay">
          No stays yet. <Link to="/home">Browse homes →</Link>
        </div>
      )}
      {data?.bookings.map((stay) => (
        <Booking
          key={stay._id}
          stay={stay}
          today={data.today}
          refresh={refresh}
        />
      ))}
    </main>
  );
}
