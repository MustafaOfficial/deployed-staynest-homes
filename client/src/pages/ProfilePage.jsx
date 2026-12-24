import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { clearAuth } from "../store/authSlice.js";
import styles from "./ProfilePage.module.css";

/**
 * ProfilePage — `/profile` page (protected by ProtectedRoute).
 *
 * Currently a lightweight placeholder card while full profile details are built
 * later. Houses the Logout button moved out of Navbar to keep navigation cleaner,
 * especially on smaller screens.
 */
function ProfilePage() {
  // dispatch clears Redux auth state; navigate redirects back to /login after logout
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Tracks when the logout request is in flight to prevent duplicate clicks
  const [loggingOut, setLoggingOut] = useState(false);

  // Logs the user out: asks Express to destroy the session, clears Redux auth
  // state (which also resets favourites via favouritesSlice), and navigates to /login.
  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors so we still clear local state and never leave the user stuck
    }

    dispatch(clearAuth());
    navigate("/login");
  }

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>Profile page coming soon.</p>

        {/* Account actions section holding the Logout button */}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>
    </main>
  );
}

export default ProfilePage;
