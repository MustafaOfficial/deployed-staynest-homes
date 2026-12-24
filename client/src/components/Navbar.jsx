import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { toggleViewMode } from "../store/authSlice.js";
// Shared SVG icon components keep Navbar markup short and easy to read
import {
  CalendarIcon,
  HeartIcon,
  HomeIcon,
  LoginIcon,
  ProfileIcon,
  SwitchIcon,
} from "./Icons.jsx";
// CSS Module import: Vite scopes class names automatically (e.g. styles.header)
// so styles here never collide with other components.
import styles from "./Navbar.module.css";

/**
 * Top navigation bar rendered on every page via Layout.
 *
 * Phase 5 is complete:
 * - 5.1: Sticky white bar, rose logo, and responsive container
 * - 5.2: Role/login filtering using Redux auth state (`isLoggedIn` and `user.role`),
 *        matching the rules in `views/partials/nav.ejs`
 * - 5.3: Active route highlighting with <NavLink>
 * - 5.4: Logout moved to ProfilePage and Add Home moved to HostHomeListPage to keep
 *        the navbar cleaner on small screens
 */
function Navbar() {
  // Read login status, user object, and current UI viewMode ("host" or "traveller") from Redux
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const user = useSelector((state) => state.auth.user);
  const viewMode = useSelector((state) => state.auth.viewMode); // role is "host" or "guest"; optional chaining avoids a crash when user is null
  const role = user?.role;
  // A host account can toggle between Host mode and Traveller mode in the UI
  const isHostAccount = isLoggedIn && role === "host";
  const isHostMode = isHostAccount && viewMode === "host";

  // dispatch sends actions to Redux; navigate/location handle client-side redirects
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  // NavLink calls this function with { isActive }, which is true when the link's URL
  // matches the current page. We then add the .active class for the rose highlight.
  const linkClass = ({ isActive }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link;

  // Toggles a host account between Host mode and Traveller mode and navigates to an
  // appropriate landing page (away from /host/* when switching to Traveller, or to
  // /host/host-home-list when switching back to Host).
  function handleSwitchMode() {
    dispatch(toggleViewMode());

    if (isHostMode) {
      if (location.pathname.startsWith("/host")) {
        navigate("/home");
      }
    } else {
      navigate("/host/host-home-list");
    }
  }

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        {/* Brand logo: always visible—centered in the slim top bar on phones (< 640px)
            and left-aligned in the full navbar on tablet/desktop (>= 640px).
            Links to /host/host-home-list in Host mode, or /home otherwise. */}
        <Link
          to={isHostMode ? "/host/host-home-list" : "/home"}
          className={styles.logo}
        >
          StayNest Homes
        </Link>

        <nav className={styles.nav} aria-label="Main navigation">
          {/* Mobile-only Explore tab: shown in the fixed bottom bar (< 640px) for Traveller
              and logged-out views so users always have a one-tap link to /home within thumb reach.
              (In Host mode, the Listings tab already navigates to /host/host-home-list.) */}
          {!isHostMode && (
            <NavLink
              to="/home"
              className={({ isActive }) =>
                `${linkClass({ isActive })} ${styles.mobileOnlyLink}`
              }
              aria-label="Home"
              title="Home"
            >
              <HomeIcon className={styles.navIcon} />
              <span className={styles.navLabel}>Explore</span>
            </NavLink>
          )}

          {/* Host-only links: shown only when logged in as a host AND currently in Host mode.
              Add Home lives on HostHomeListPage to keep the navbar uncluttered. */}
          {isHostMode && (
            <>
              <NavLink
                to="/host/host-home-list"
                className={linkClass}
                aria-label="Listings"
                title="Listings"
              >
                <HomeIcon className={styles.navIcon} />
                <span className={styles.navLabel}>Listings</span>
              </NavLink>

              {/* Host-only link to view guest reservations across this host's own homes */}
              <NavLink
                to="/host/bookings"
                className={linkClass}
                aria-label="Bookings"
                title="Bookings"
              >
                <CalendarIcon className={styles.navIcon} />
                <span className={styles.navLabel}>Bookings</span>
              </NavLink>
            </>
          )}

          {/* Traveller links: shown for regular guests and for hosts currently in Traveller mode */}
          {isLoggedIn && !isHostMode && (
            <>
              <NavLink
                to="/bookings"
                className={linkClass}
                aria-label="Bookings"
                title="Bookings"
              >
                <CalendarIcon className={styles.navIcon} />
                <span className={styles.navLabel}>Bookings</span>
              </NavLink>

              <NavLink
                to="/favourites"
                className={linkClass}
                aria-label="Favourites"
                title="Favourites"
              >
                <HeartIcon className={styles.navIcon} />
                <span className={styles.navLabel}>Favourites</span>
              </NavLink>
            </>
          )}

          {/* Profile link available to any logged-in user in either mode */}
          {isLoggedIn && (
            <NavLink
              to="/profile"
              className={linkClass}
              aria-label="Profile"
              title="Profile"
            >
              <ProfileIcon className={styles.navIcon} />
              <span className={styles.navLabel}>Profile</span>
            </NavLink>
          )}

          {/* Mode toggle button shown only for host accounts.
              Uses a compact icon + short label ("Traveller" / "Host") on mobile,
              and the full pill text ("Switch to Traveller" / "Switch to Host") on >= 640px. */}
          {isHostAccount && (
            <button
              type="button"
              className={styles.switchModeButton}
              onClick={handleSwitchMode}
              aria-label={isHostMode ? "Switch to Traveller" : "Switch to Host"}
              title={isHostMode ? "Switch to Traveller" : "Switch to Host"}
            >
              <SwitchIcon className={styles.navIcon} />
              <span className={styles.switchLabelMobile}>
                {isHostMode ? "Traveller" : "Host"}
              </span>
              <span className={styles.switchLabelDesktop}>
                {isHostMode ? "Switch to Traveller" : "Switch to Host"}
              </span>
            </button>
          )}

          {/* Logged-out link (plain Link: the old EJS nav never highlighted Login) */}
          {!isLoggedIn && (
            <Link
              to="/login"
              className={styles.loginLink}
              aria-label="Login"
              title="Login"
            >
              <LoginIcon className={styles.navIcon} />
              <span className={styles.navLabel}>Login</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
