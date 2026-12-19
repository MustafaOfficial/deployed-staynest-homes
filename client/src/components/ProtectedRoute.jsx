import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

/**
 * ProtectedRoute — layout-style route guard for pages that require a logged-in user.
 *
 * Used in App.jsx as `<Route element={<ProtectedRoute />}>` wrapping child routes
 * such as `/favourites`, `/bookings`, and `/reserve/:homeId`.
 *
 * Note: App.jsx already waits for `state.auth.checked` to become `true` (after the
 * initial `/api/auth/me` session check finishes) before rendering `<Routes>`, so
 * this component will never cause a premature redirect flicker on page refresh.
 */
function ProtectedRoute() {
  // Read the current login status from the Redux auth slice
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  const location = useLocation();
  const role = useSelector((s) => s.auth.user?.role);
  // If the user is not logged in, redirect to /login.
  // `replace` overwrites the protected URL in browser history so clicking Back
  // doesn't bounce the user right back into the redirect.
  if (!isLoggedIn) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Otherwise, render whichever child route matched inside this guard
  if (role !== "guest") return <Navigate to="/home" replace />;
  return <Outlet />;
}

export default ProtectedRoute;
