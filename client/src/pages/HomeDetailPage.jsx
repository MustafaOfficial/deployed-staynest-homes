import FavouriteButton from "../components/FavouriteButton";
import useHome from "../useHome";
import { Link } from "react-router-dom";
import styles from "./HomeDetailPage.module.css";

// Default house photo used when a home has an empty photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1600&q=80";

/**
 * HomeDetailPage — `/home/:homeId` page displaying a single home's photo,
 * location, description, nightly rate, and a Reserve Now link.
 */
function HomeDetailPage() {
  const { home, homeId, error } = useHome();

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
        {/* Left: Image Panel with overlaid Back button and price badge */}
        <div className={styles.imagePanel}>
          <img
            src={home.photoUrl || FALLBACK_IMAGE_URL}
            alt={home.name}
            className={styles.image}
            onError={(e) => {
              // Retry with the fallback only once.
              if (e.currentTarget.src === FALLBACK_IMAGE_URL) return;
              e.currentTarget.src = FALLBACK_IMAGE_URL;
            }}
          />

          <Link to="/home" className={styles.backButton}>
            <svg
              className={styles.icon}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back
          </Link>

          <div className={styles.priceBadge}>
            <span className={styles.priceBadgeAmount}>${home.price}</span>
            <span className={styles.priceBadgeUnit}> / night</span>
          </div>
        </div>

        {/* Right: Info Panel */}
        <div className={styles.infoPanel}>
          <div className={styles.infoTop}>
            {/* Location and House No badge */}
            <div className={styles.metaRow}>
              <div className={styles.location}>
                <svg
                  className={styles.icon}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                {home.location}
              </div>

              <span className={styles.houseIdBadge}>House No : {homeId}</span>
            </div>

            {/* Home Title */}
            <h1 className={styles.title}>{home.name}</h1>

            {/* Description */}
            {home.description && (
              <p className={styles.description}>{home.description}</p>
            )}

            {home.reviews.length > 0 && (
              <section className="stay">
                <h2>
                  Guest reviews ·{" "}
                  {(
                    home.reviews.reduce((sum, r) => sum + r.stars, 0) /
                    home.reviews.length
                  ).toFixed(1)}{" "}
                  ★
                </h2>
                {home.reviews.map((r, i) => (
                  <p key={i}>
                    {r.stars} ★ {r.review}
                  </p>
                ))}
              </section>
            )}
            <div className={styles.chipsRow}>
              <div className={styles.chip}>
                <svg
                  className={styles.chipIcon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
                  />
                </svg>
                <span className={styles.chipPrice}>
                  ${home.price} <span className={styles.chipUnit}>/ night</span>
                </span>
              </div>
            </div>
          </div>

          {/* Bottom: Action Buttons (FavouriteButton renders for logged-in guests only) */}
          <div className={styles.actions}>
            <FavouriteButton home={home} />
            <Link to={`/reserve/${home._id}`} className={styles.reserveLink}>
              <svg
                className={styles.icon}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              Reserve Now
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default HomeDetailPage;
