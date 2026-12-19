import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiDelete, apiPost } from "../api";
export default function BookingsPage() {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    apiGet("/api/bookings")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  async function change(request) {
    try {
      setError("");
      await request;
      setData(await apiGet("/api/bookings"));
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <main style={{ maxWidth: "48rem", margin: "2rem auto", padding: "1rem" }}>
      <h1>Your Bookings</h1>
      {error && <p role="alert">{error}</p>}
      {data?.bookings.length === 0 && (
        <p>
          No stays yet. <Link to="/home">Browse homes →</Link>
        </p>
      )}
      {data?.bookings.map((s) => (
        <article key={s._id} className="stay">
          <h2>
            <Link to={"/home/" + s.homeId}>{s.name}</Link>
          </h2>
          <p>
            {s.arrival} – {s.departure} · ${s.total.toFixed(2)}
          </p>
          {s.arrival > data.today ? (
            <div className="tools">
              <button
                onClick={() =>
                  window.confirm("Cancel your booking?") &&
                  change(apiDelete("/api/bookings/" + s._id))
                }
              >
                Cancel stay
              </button>
            </div>
          ) : s.departure > data.today ? (
            <p>In progress</p>
          ) : s.stars ? (
            <p>
              {s.stars} ★ {s.review}
            </p>
          ) : (
            <form
              className="tools"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                change(
                  apiPost("/api/bookings/" + s._id + "/review", {
                    stars: Number(f.get("stars")),
                    review: f.get("review"),
                  }),
                );
              }}
            >
              <select name="stars" aria-label="Rating">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option value={n} key={n}>
                    {n} ★
                  </option>
                ))}
              </select>
              <input
                required
                name="review"
                aria-label="Review"
                maxLength={800}
                placeholder="How was your stay?"
              />
              <button>Publish review</button>
            </form>
          )}
        </article>
      ))}
    </main>
  );
}
