import { Link } from "react-router-dom";
import styles from "./HomeCard.module.css";

// Default house photo used when a home has an empty photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80";

/**
 * HomeCard — reusable display card for a single home listing.
 *
 * Props:
 * - home: Home document from the API ({ _id, name, price, location, capacity, photoUrl, description, host }).
 * - children: Optional action slot rendered beside the Details link (e.g. FavouriteButton
 *   on the public list/favourites pages, or Edit/Delete buttons on the host list page).
 */
function HomeCard({ home, children }) {
  // Build the host's full name when `home.host` is populated with firstName/lastName.
  // Checking typeof === "object" safely handles cases where `host` is missing or an unpopulated ID string.
  const hostName =
    home.host && typeof home.host === "object"
      ? [home.host.firstName, home.host.lastName].filter(Boolean).join(" ")
      : "";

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
            e.currentTarget.onerror = null;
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

          {/* Host (owner) byline with a small user icon, shown when host info is populated */}
          {hostName && (
            <div className={styles.hostRow}>
              <svg
                className={styles.hostIcon}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <span className={styles.hostText}>Hosted by {hostName}</span>
            </div>
          )}

          {/* Guest capacity row with users icon, shown when the home has a capacity value */}
          {home.capacity && (
            <div className={styles.capacityRow}>
              <svg
                className={styles.capacityIcon}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <span className={styles.capacityText}>
                Capacity: {home.capacity}{" "}
                {home.capacity === 1 ? "guest" : "guests"}
              </span>
            </div>
          )}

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
