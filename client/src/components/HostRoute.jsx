import { useSelector } from "react-redux";
import { Link, Navigate, Outlet } from "react-router-dom";

/**
 * HostRoute — layout-style route guard for pages that require a logged-in host
 * currently using Host mode.
 *
 * Used in App.jsx as `<Route element={<HostRoute />}>` wrapping `/host/...` routes
 * (`/host/host-home-list`, `/host/bookings`, `/host/add-home`, `/host/edit-home/:homeId`,
 * `/host/home-added`).
 *
 * Behaviour:
 * - Not logged in -> redirect to `/login` (using `replace` so Back isn't trapped).
 * - Logged in as a non-host (e.g. "guest") -> show a 403 message with a link home.
 * - Logged in as a host who switched to Traveller mode (`viewMode !== "host"`) ->
 *   redirect to `/home` so host-only pages stay hidden until they switch back.
 * - Logged in with `role === "host"` and `viewMode === "host"` -> render `<Outlet />`.
 */
function HostRoute() {
  // Read login status, user object, and UI viewMode from the Redux auth slice
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const user = useSelector((state) => state.auth.user);
  const viewMode = useSelector((state) => state.auth.viewMode);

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

  // Hosts who switched to Traveller mode are redirected away from host-exclusive pages
  if (viewMode !== "host") {
    return <Navigate to="/home" replace />;
  }

  // User is logged in as a host in Host mode — render the nested host route
  return <Outlet />;
}

export default HostRoute;
