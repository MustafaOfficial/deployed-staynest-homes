import { Link } from "react-router-dom";
import styles from "./HomeCard.module.css";

// Default house photo used when a home has an empty photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80";

/**
 * HomeCard — reusable display card for a single home listing.
 *
 * Props:
 * - home: Home document from the API ({ _id, name, price, location, photoUrl, description }).
 * - children: Optional action slot rendered beside the Details link (e.g. FavouriteButton
 *   on the public list/favourites pages, or Edit/Delete buttons on the host list page).
 */
function HomeCard({ home, children }) {
  return (
    <div className={styles.card}>
      {/* Cover image container with 16:9 aspect ratio and fallback for missing/broken photos */}
      <div className={styles.imageWrap}>
        <img
          src={home.photoUrl || FALLBACK_IMAGE_URL}
          alt={home.name}
          className={styles.image}
          // Note: see "Image onError Fallback" in ../../NOTES.md:1
          onError={(e) => {
            if (e.currentTarget.src === FALLBACK_IMAGE_URL) return;
            e.currentTarget.src = FALLBACK_IMAGE_URL;
          }}
        />
      </div>

      {/* Card body: top info block + bottom price & actions footer */}
      <div className={styles.body}>
        <div>
          {/* Location badge with pin icon */}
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
            <span className={styles.locationText}>{home.location}</span>
          </div>

          {/* Home title (single-line truncated) */}
          <h4 className={styles.name}>{home.name}</h4>

          {/* Optional description clamped to 2 lines */}
          {home.description && (
            <p className={styles.description}>{home.description}</p>
          )}
        </div>

        {/* Footer: nightly price + optional slot + Details link */}
        <div className={styles.footer}>
          <div className={styles.priceRow}>
            <span className={styles.priceLabel}>Price</span>
            <div>
              <span className={styles.price}>${home.price}</span>
              <span className={styles.perNight}> / night</span>
            </div>
          </div>

          <div className={styles.actions}>
            {children}
            <Link to={`/home/${home._id}`} className={styles.detailsLink}>
              <svg
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
              Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomeCard;
