import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import FavouriteButton from "../components/FavouriteButton.jsx";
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
            {/* Location and guest capacity badge */}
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

              {/* Guest capacity badge replacing the raw MongoDB ID ("House No") */}
              {home.capacity && (
                <span className={styles.capacityBadge}>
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
                  ${home.price}{" "}
                  <span className={styles.chipUnit}>/ night</span>
                </span>
              </div>

              {/* Host (owner) info chip displayed beside the price chip when host info is populated */}
              {hostName && (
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
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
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
                    <svg
                      className={styles.contactIcon}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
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
                    <svg
                      className={styles.contactIcon}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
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
