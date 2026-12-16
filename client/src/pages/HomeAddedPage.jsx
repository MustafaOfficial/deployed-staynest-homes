import { Link, Navigate, useLocation } from "react-router-dom";
import styles from "./HomeAddedPage.module.css";

/**
 * HomeAddedPage — `/host/home-added` confirmation route (protected by HostRoute).
 *
 * Reads the newly created home passed via React Router `location.state.home`
 * from HomeFormPage. If no state is present (e.g. direct navigation or refresh),
 * redirects back to `/host/host-home-list`.
 */
function HomeAddedPage() {
  const location = useLocation();
  const home = location.state?.home;

  // Guard against direct visits or page refreshes where router state is empty
  if (!home) {
    return <Navigate to="/host/host-home-list" replace />;
  }

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <div className={styles.emoji}>🎉</div>
        <h2 className={styles.title}>Home Registered Successfully!</h2>

        {/* Newly registered home name */}
        <p className={styles.nameLine}>
          Home name is: <span className={styles.homeName}>{home.name}</span>
        </p>

        {/* Show description if provided, otherwise keep vertical spacing consistent */}
        {home.description ? (
          <p className={styles.description}>{home.description}</p>
        ) : (
          <div className={styles.spacer} />
        )}

        <Link to="/host/add-home" className={styles.button}>
          Add Another Home
        </Link>
      </div>
    </main>
  );
}

export default HomeAddedPage;
