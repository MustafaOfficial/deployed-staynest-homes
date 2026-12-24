import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

/**
 * TravellerOnlyRoute — layout-style route guard for pages that belong to the
 * traveller/browsing experience (`/home`, `/bookings`, `/favourites`, `/reserve/:homeId`).
 *
 * Behaviour:
 * - Logged in as a host currently in Host mode (`role === "host"` and `viewMode === "host"`) ->
 *   redirect to `/host/host-home-list` (using `replace` so the Back button isn't trapped).
 * - Logged-out visitors, guests, and hosts who switched to Traveller mode ->
 *   render `<Outlet />` as normal.
 */
function TravellerOnlyRoute() {
  // Read login status, user role, and current UI viewMode from Redux
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const role = useSelector((state) => state.auth.user?.role);
  const viewMode = useSelector((state) => state.auth.viewMode);

  // Keep hosts inside the host section until they explicitly click "Switch to Traveller"
  if (isLoggedIn && role === "host" && viewMode === "host") {
    return <Navigate to="/host/host-home-list" replace />;
  }

  // Visitor is browsing as a traveller (or logged out) — render the matched child route
  return <Outlet />;
}

export default TravellerOnlyRoute;
