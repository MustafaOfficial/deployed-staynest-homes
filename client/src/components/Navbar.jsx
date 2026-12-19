import { apiPost } from "../api.js";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { clearAuth } from "../store/authSlice.js";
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
 * - 5.4: Logout button calling POST /api/auth/logout, dispatching clearAuth(),
 *        and navigating to /login
 */
function Navbar() {
  // Read login status and the user object saved by App.jsx from /api/auth/me
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const user = useSelector((state) => state.auth.user);
  // role is "host" or "guest"; optional chaining avoids a crash when user is null
  const role = user?.role;

  // dispatch sends actions to Redux; navigate changes the URL without a page reload
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // NavLink calls this function with { isActive }, which is true when the link's URL
  // matches the current page. We then add the .active class for the rose highlight.
  const linkClass = ({ isActive }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link;

  // Logs the user out: asks Express to destroy the session, clears Redux auth
  // state so the navbar updates instantly, then sends the user to /login.
  const [failed, setFailed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  async function handleLogout() {
    setLoggingOut(true);
    try {
      await apiPost("/api/auth/logout");
      setFailed(false);
    } catch {
      setLoggingOut(false);
      setFailed(true);
      return;
    }
    setLoggingOut(false);
    dispatch(clearAuth());
    navigate("/login");
  }

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        {/* Brand logo linking back to the main homes listing (plain Link: never highlighted in EJS nav) */}
        <Link to="/home" className={styles.logo}>
          StayNest Homes
        </Link>

        <nav className={styles.nav}>
          {/* Home link is always visible regardless of login status or role */}
          <NavLink to="/home" className={linkClass}>
            Home
          </NavLink>

          {/* Host-only links (copies the role === 'host' rule from views/partials/nav.ejs) */}
          {isLoggedIn && role === "host" && (
            <>
              <NavLink to="/host/add-home" className={linkClass}>
                Add Home
              </NavLink>
              <NavLink to="/host/host-home-list" className={linkClass}>
                Host Homes List
              </NavLink>
            </>
          )}

          {/* Guest-only links (copies the role === 'guest' rule from views/partials/nav.ejs) */}
          {isLoggedIn && role === "guest" && (
            <>
              <NavLink to="/bookings" className={linkClass}>
                Bookings
              </NavLink>
              <NavLink to="/favourites" className={linkClass}>
                Favourites
              </NavLink>
            </>
          )}

          {/* Logout button for any logged-in user, host or guest (copies the logout form in views/partials/nav.ejs) */}
          {isLoggedIn && (
            <button
              type="button"
              className={styles.logoutButton}
              disabled={loggingOut}
              onClick={handleLogout}
            >
              Logout
            </button>
          )}

          {/* Logged-out link (plain Link: the old EJS nav never highlighted Login) */}
          {!isLoggedIn && (
            <Link to="/login" className={styles.loginLink}>
              Login
            </Link>
          )}
        </nav>
      </div>
      {failed && isLoggedIn && <p role="alert">Logout failed. Please retry.</p>}
    </header>
  );
}

export default Navbar;
