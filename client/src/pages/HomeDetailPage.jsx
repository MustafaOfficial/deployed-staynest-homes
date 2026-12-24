import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import FavouriteButton from "../components/FavouriteButton.jsx";
// Shared SVG icon components from Icons.jsx
import {
  BanknotesIcon,
  CalendarIcon,
  ChevronLeftIcon,
  LocationIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
  UsersIcon,
} from "../components/Icons.jsx";
import styles from "./HomeDetailPage.module.css";

// Default house photo used when a home has an empty photoUrl or its image fails to load
const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1600&q=80";

/**
 * HomeDetailPage — `/home/:homeId` page displaying a single home's photo,
 * location, description, nightly rate, and a Reserve Now link.
 */
function HomeDetailPage() {
  // Read the dynamic :homeId segment from the URL
  const { homeId } = useParams();
  const navigate = useNavigate();
  // Read login state from Redux so we know whether to show host contact details or a login prompt
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  // Single home document returned by /api/homes/:homeId ({ home: {...} })
  const [home, setHome] = useState(null);
  // True while the fetch for this homeId is in flight
  const [loading, setLoading] = useState(true);
  // Holds a user-friendly error message if the request fails
  const [error, setError] = useState("");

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
          setError(data.message || "Could not load home details.");
          return;
        }

        setHome(data.home);
      } catch {
        // Network failure or invalid JSON response
        setError("Could not load home details.");
      } finally {
        setLoading(false);
      }
    }

    loadHome();
    // Re-fetch when isLoggedIn changes so logging in/out updates the host's contact details
  }, [homeId, navigate, isLoggedIn]);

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

  // Build the host's full name and contact fields when `home.host` is populated.
  // Checking typeof === "object" safely handles missing or unpopulated host references.
  const hostObj =
    home.host && typeof home.host === "object" ? home.host : null;
  const hostName = hostObj
    ? [hostObj.firstName, hostObj.lastName].filter(Boolean).join(" ")
    : "";
  const hostPhone = hostObj?.phone || "";
  const hostEmail = hostObj?.email || "";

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
              // Clear onerror first so a failing fallback image cannot trigger an infinite loop
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_IMAGE_URL;
            }}
          />

          <Link to="/home" className={styles.backButton}>
            <ChevronLeftIcon className={styles.icon} />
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
            {/* Location and guest capacity badge */}
            <div className={styles.metaRow}>
              <div className={styles.location}>
                <LocationIcon className={styles.icon} />
                {home.location}
              </div>

              {/* Guest capacity badge replacing the raw MongoDB ID ("House No") */}
              {home.capacity && (
                <span className={styles.capacityBadge}>
                  <UsersIcon className={styles.capacityIcon} />
                  Capacity: {home.capacity}{" "}
                  {home.capacity === 1 ? "guest" : "guests"}
                </span>
              )}
            </div>

            {/* Home Title */}
            <h1 className={styles.title}>{home.name}</h1>

            {/* Description */}
            {home.description && (
              <p className={styles.description}>{home.description}</p>
            )}

            {/* Price and host info chips */}
            <div className={styles.chipsRow}>
              <div className={styles.chip}>
                <BanknotesIcon className={styles.chipIcon} />
                <span className={styles.chipPrice}>
                  ${home.price}{" "}
                  <span className={styles.chipUnit}>/ night</span>
                </span>
              </div>

              {/* Host (owner) info chip displayed beside the price chip when host info is populated */}
              {hostName && (
                <div className={styles.chip}>
                  <UserIcon className={styles.chipIcon} />
                  <span className={styles.chipText}>
                    <span className={styles.chipLabel}>Hosted by </span>
                    {hostName}
                  </span>
                </div>
              )}
            </div>

            {/* Host Contact box: clickable tel/mailto links for logged-in users, or a login prompt */}
            <div className={styles.contactBox}>
              <h2 className={styles.contactTitle}>Host Contact</h2>

              {isLoggedIn ? (
                <div className={styles.contactList}>
                  <div className={styles.contactRow}>
                    <PhoneIcon className={styles.contactIcon} />
                    <span className={styles.contactLabel}>Phone:</span>
                    {hostPhone ? (
                      <a
                        href={`tel:${hostPhone}`}
                        className={styles.contactLink}
                      >
                        {hostPhone}
                      </a>
                    ) : (
                      <span className={styles.contactFallback}>
                        Not provided
                      </span>
                    )}
                  </div>

                  <div className={styles.contactRow}>
                    <MailIcon className={styles.contactIcon} />
                    <span className={styles.contactLabel}>Email:</span>
                    {hostEmail ? (
                      <a
                        href={`mailto:${hostEmail}`}
                        className={styles.contactLink}
                      >
                        {hostEmail}
                      </a>
                    ) : (
                      <span className={styles.contactFallback}>
                        Not provided
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className={styles.loginPrompt}>
                  <Link to="/login" className={styles.loginPromptLink}>
                    Log in
                  </Link>{" "}
                  to view host contact details.
                </p>
              )}
            </div>
          </div>

          {/* Bottom: Action Buttons (FavouriteButton renders for any logged-in user, guest or host) */}
          <div className={styles.actions}>
            <FavouriteButton home={home} />
            <Link to={`/reserve/${home._id}`} className={styles.reserveLink}>
              <CalendarIcon className={styles.icon} />
              Reserve Now
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default HomeDetailPage;
