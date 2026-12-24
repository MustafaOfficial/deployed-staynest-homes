import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

/**
 * GuestOnlyRoute — layout-style route guard for authentication pages (`/login` and `/signup`)
 * that should only be visible when the visitor is logged out.
 *
 * Behaviour:
 * - Already logged in -> redirect to `/home` (using `replace` so the Back button does
 *   not loop back into `/login` or `/signup`).
 * - Logged out -> render `<Outlet />` for the matched auth page.
 */
function GuestOnlyRoute() {
  // Read login status from the Redux auth slice (App.jsx already waits for auth.checked)
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  // Logged-in users do not need to see login or signup forms
  if (isLoggedIn) {
    return <Navigate to="/home" replace />;
  }

  // Visitor is logged out — render the nested auth route (/login or /signup)
  return <Outlet />;
}

export default GuestOnlyRoute;
