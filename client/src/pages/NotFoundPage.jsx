import { Link } from "react-router-dom";
import styles from "./NotFoundPage.module.css";

/**
 * NotFoundPage — catch-all `*` route nested inside `Layout` in `App.jsx`.
 *
 * Mirrors `views/error404.ejs` so any unknown URL renders a centered 404 message
 * below the shared Navbar. Uses React Router's `<Link to="/home">` for client-side
 * navigation directly to `/home` without a full page reload or an extra `/` redirect hop.
 */
function NotFoundPage() {
  return (
    <main className={styles.container}>
      <h1 className={styles.code}>404</h1>
      <h2 className={styles.title}>Page Not Found</h2>
      <p className={styles.message}>
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link to="/home" className={styles.button}>
        Go Home
      </Link>
    </main>
  );
}

export default NotFoundPage;
