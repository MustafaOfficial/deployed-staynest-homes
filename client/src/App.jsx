import { fetchApi } from "./api.js";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setFavourites } from "./store/favouritesSlice";
import {
  Navigate,
  Route,
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
} from "react-router-dom";
import { loadHome } from "./useHome";
import HostRoute from "./components/HostRoute.jsx";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import BookingsPage from "./pages/BookingsPage.jsx";
import FavouritesPage from "./pages/FavouritesPage.jsx";
import HomeAddedPage from "./pages/HomeAddedPage.jsx";
import HomeDetailPage from "./pages/HomeDetailPage.jsx";
import HomeFormPage from "./pages/HomeFormPage.jsx";
import HomeListPage from "./pages/HomeListPage.jsx";
import HostHomeListPage from "./pages/HostHomeListPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ReservePage from "./pages/ReservePage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import { clearAuth, setAuth } from "./store/authSlice.js";

// Top-level router table mapping every frontend URL path to its page component.
// All routes are nested inside the pathless <Route element={<Layout />}> so the shared
// header/navbar renders on every page; ProtectedRoute and HostRoute guard auth/host routes.
function App() {
  const dispatch = useDispatch();
  // Read whether the initial /api/auth/me session check has finished
  const checked = useSelector((state) => state.auth.checked);

  // Run once when the app loads (including after a browser refresh) to ask Express
  // if the user already has a valid session cookie and restore it into Redux.
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetchApi("/api/auth/me");
        if (!res.ok) {
          // If the server responds with an error, treat the user as logged out
          dispatch(clearAuth());
          return;
        }

        const data = await res.json();
        // Save { isLoggedIn, user } into Redux and mark checked = true
        dispatch(setAuth(data));
      } catch {
        // On a network/parse error, still mark checked = true so the app doesn't hang
        dispatch(clearAuth());
      }
    }

    const expire = () => dispatch(clearAuth());
    window.addEventListener("sessionexpired", expire);
    checkAuth();
    return () => window.removeEventListener("sessionexpired", expire);
  }, [dispatch]);

  // Wait until the initial session check finishes before rendering routes.
  // This prevents protected routes (added in Phase 7) from redirecting a
  // logged-in user to /login while /api/auth/me is still in flight.
  const guest = useSelector((s) =>
    s.auth.user?.role === "guest" ? s.auth.user._id : null,
  );
  useEffect(() => {
    if (!guest) return;
    const controller = new AbortController();
    fetchApi("/api/favourites", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && !controller.signal.aborted)
          dispatch(setFavourites(data.homes));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [guest, dispatch]);
  if (!checked) {
    return <p>Loading...</p>;
  }

  return <RouterProvider router={router} />;
}
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      element={<Layout />}
      errorElement={<p role="alert">Could not load page. Please refresh.</p>}
    >
      {/* Redirect the root URL (/) to /home using replace so Back navigation isn't trapped */}
      <Route path="/" element={<Navigate to="/home" replace />} />

      {/* Public home browsing & authentication pages */}
      <Route path="/home" element={<HomeListPage />} />
      <Route
        path="/home/:homeId"
        loader={loadHome}
        hydrateFallbackElement={<p>Loading...</p>}
        element={<HomeDetailPage />}
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Protected routes (must be logged in; ProtectedRoute redirects to /login otherwise) */}
      <Route element={<ProtectedRoute />}>
        <Route path="/favourites" element={<FavouritesPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route
          path="/reserve/:homeId"
          loader={loadHome}
          hydrateFallbackElement={<p>Loading...</p>}
          element={<ReservePage />}
        />
      </Route>

      {/* Host-only routes (must be logged in with role === "host"; HostRoute redirects
            to /login if logged out or renders a 403 message for non-hosts).
            Both /host/add-home and /host/edit-home/:homeId share HomeFormPage. */}
      <Route element={<HostRoute />}>
        <Route path="/host/host-home-list" element={<HostHomeListPage />} />
        <Route path="/host/add-home" element={<HomeFormPage key="add" />} />
        <Route
          path="/host/edit-home/:homeId"
          element={<HomeFormPage key="edit" />}
        />
        <Route path="/host/home-added" element={<HomeAddedPage />} />
      </Route>

      {/* Catch-all route for any unknown URL */}
      <Route path="*" element={<NotFoundPage />} />
    </Route>,
  ),
);
export default App;
