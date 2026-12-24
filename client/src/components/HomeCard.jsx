import { Link } from "react-router-dom";
// Shared SVG icon components from Icons.jsx
import { EyeIcon, LocationIcon, UserIcon, UsersIcon } from "./Icons.jsx";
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
            <LocationIcon className={styles.icon} />
            <span className={styles.locationText}>{home.location}</span>
          </div>

          {/* Home title (single-line truncated) */}
          <h4 className={styles.name}>{home.name}</h4>

          {/* Host (owner) byline with a small user icon, shown when host info is populated */}
          {hostName && (
            <div className={styles.hostRow}>
              <UserIcon className={styles.hostIcon} />
              <span className={styles.hostText}>Hosted by {hostName}</span>
            </div>
          )}

          {/* Guest capacity row with users icon, shown when the home has a capacity value */}
          {home.capacity && (
            <div className={styles.capacityRow}>
              <UsersIcon className={styles.capacityIcon} />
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
              <EyeIcon />
              Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomeCard;
