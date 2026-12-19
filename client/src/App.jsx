import { apiGet } from "./api.js";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loadFavourites } from "./store/favouritesSlice";
import {
  Navigate,
  Route,
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
} from "react-router-dom";
import { loadHome, loadHomes, reserveHome } from "./useHome";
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

// Restore the session before rendering protected routes.
function App() {
  const dispatch = useDispatch();
  // Read whether the initial /api/auth/me session check has finished
  const checked = useSelector((state) => state.auth.checked);

  useEffect(() => {
    const controller = new AbortController();
    const expire = () => dispatch(clearAuth());
    window.addEventListener("sessionexpired", expire);
    apiGet("/api/auth/me", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) dispatch(setAuth(data));
      })
      .catch(() => {
        if (!controller.signal.aborted) expire();
      });
    return () => {
      controller.abort();
      window.removeEventListener("sessionexpired", expire);
    };
  }, [dispatch]);

  const guest = useSelector((s) =>
    s.auth.user?.role === "guest" ? s.auth.user._id : null,
  );
  useEffect(() => {
    if (!guest) return;
    const pending = dispatch(loadFavourites());
    return () => pending.abort();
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
      hydrateFallbackElement={<p>Loading...</p>}
      errorElement={
        <main className="stay" role="alert">
          Could not load this page. <a href="/home">Return to homes</a>
        </main>
      }
    >
      {/* Redirect the root URL (/) to /home using replace so Back navigation isn't trapped */}
      <Route path="/" element={<Navigate to="/home" replace />} />

      {/* Public home browsing & authentication pages */}
      <Route path="/home" loader={loadHomes} element={<HomeListPage />} />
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
          action={reserveHome}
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
