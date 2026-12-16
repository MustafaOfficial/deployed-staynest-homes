import { useSelector } from "react-redux";
import { Link, Navigate, Outlet } from "react-router-dom";

/**
 * HostRoute — layout-style route guard for pages that require a logged-in host.
 *
 * Used in App.jsx as `<Route element={<HostRoute />}>` wrapping `/host/...` routes (`/host/host-home-list`, `/host/add-home`, `/host/edit-home/:homeId`, `/host/home-added`).
 *
 * Behaviour:
 * - Not logged in -> redirect to `/login` (using `replace` so Back isn't trapped).
 * - Logged in as a non-host (e.g. "guest") -> show a 403 message with a link home.
 * - Logged in with `role === "host"` -> render `<Outlet />` for the matched child route.
 */
function HostRoute() {
  // Read login status and user object from the Redux auth slice
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const user = useSelector((state) => state.auth.user);

  // role is "guest" or "host"; optional chaining avoids a crash if user is null
  const role = user?.role;

  // Unauthenticated visitors must log in first
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  // Authenticated guests who try to open a /host/... URL see a 403 notice
  if (role !== "host") {
    return (
      <div style={{ padding: "2rem", textAlign: "center" }}>
        <h1>403 – Host access is required</h1>
        <p>You must be logged in as a host to view this page.</p>
        <Link to="/home">Go back home</Link>
      </div>
    );
  }

  // User is logged in as a host — render the nested host route
  return <Outlet />;
}

export default HostRoute;
