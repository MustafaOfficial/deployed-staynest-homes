import { useState } from "react";
import { Form, Link, useActionData, useNavigation } from "react-router-dom";

import useHome from "../useHome";
import HomePhoto from "../components/HomePhoto";
import styles from "./ReservePage.module.css";

function plusDay(date) {
  return new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);
}

export default function ReservePage() {
  const { home } = useHome();
  const result = useActionData();
  const busy = useNavigation().state !== "idle";
  const [arrival, start] = useState(""),
    [departure, end] = useState("");
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  const conflict =
    nights > 0 &&
    home.unavailable.some(
      (s) => arrival < s.departure && departure > s.arrival,
    );
  const dayAfter =
    arrival && arrival.length === 10 && arrival < "9999-12-31"
      ? plusDay(arrival)
      : plusDay(home.today);
  const valid = arrival >= home.today && nights > 0 && !conflict;
  const failed = result?.arrival === arrival && result?.departure === departure;
  return (
    <main className={styles.main}>
      <section className={styles.card}>
        <Link to={"/home/" + home._id} className={styles.backLink}>
          ← Back to listing
        </Link>
        <h1 className={styles.title}>Reserve {home.name}</h1>
        <div className={styles.summaryCard}>
          <HomePhoto home={home} className={styles.thumbnail} />
          <div>
            <h2 className={styles.summaryTitle}>{home.location}</h2>
            <p className={styles.summaryPrice}>${home.price} / night</p>
          </div>
        </div>
        {!home.bookable ? (
          <p className={styles.subtitle}>
            Reservations are unavailable for this listing.
          </p>
        ) : (
          <>
            {home.unavailable.length > 0 && (
              <details className={styles.calendar}>
                <summary>Unavailable dates</summary>
                {home.unavailable.map((s) => (
                  <p key={s.arrival}>
                    Check-in {s.arrival} · Checkout {s.departure}
                  </p>
                ))}
              </details>
            )}
            <Form method="post" className={styles.dates}>
              <input type="hidden" name="price" value={home.price} />
              <label>
                Check-in
                <input
                  type="date"
                  name="arrival"
                  min={home.today}
                  max="9999-12-30"
                  required
                  value={arrival}
                  onChange={(e) => {
                    start(e.target.value);
                    if (e.target.value >= departure) end("");
                  }}
                />
              </label>
              <label>
                Checkout
                <input
                  type="date"
                  name="departure"
                  min={dayAfter}
                  max="9999-12-31"
                  required
                  value={departure}
                  onChange={(e) => end(e.target.value)}
                />
              </label>
              {conflict ? (
                <p role="alert">
                  This home is booked for part of your stay. Choose other dates.
                </p>
              ) : (
                failed && <p role="alert">{result.message}</p>
              )}
              {valid && (
                <div aria-live="polite" className={styles.total}>
                  <span>
                    ${home.price} × {nights} {nights === 1 ? "night" : "nights"}
                  </span>
                  <strong>
                    $
                    {(
                      (Math.round(Number(home.price) * 100) * nights) /
                      100
                    ).toFixed(2)}
                  </strong>
                </div>
              )}
              <button className="primary" disabled={busy || !valid}>
                {busy ? "Confirming…" : "Confirm stay"}
              </button>
            </Form>
          </>
        )}
        <p className={styles.subtitle}>
          Dates use UTC. Cancel before check-in. No payment is collected.
        </p>
        <div className={styles.actions}>
          <Link to="/bookings" className={styles.secondaryButton}>
            View Bookings
          </Link>
          <Link to="/home" className={styles.secondaryButton}>
            Browse More
          </Link>
        </div>
      </section>
    </main>
  );
}
