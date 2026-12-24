import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Route, Routes } from "react-router-dom";
import GuestOnlyRoute from "./components/GuestOnlyRoute.jsx";
import HostRoute from "./components/HostRoute.jsx";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import TravellerOnlyRoute from "./components/TravellerOnlyRoute.jsx";
import BookingsPage from "./pages/BookingsPage.jsx";
import FavouritesPage from "./pages/FavouritesPage.jsx";
import HomeAddedPage from "./pages/HomeAddedPage.jsx";
import HomeDetailPage from "./pages/HomeDetailPage.jsx";
import HomeFormPage from "./pages/HomeFormPage.jsx";
import HomeListPage from "./pages/HomeListPage.jsx";
import HostBookingsPage from "./pages/HostBookingsPage.jsx";
import HostHomeListPage from "./pages/HostHomeListPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import ReservePage from "./pages/ReservePage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import { clearAuth, setAuth } from "./store/authSlice.js";
import {
  setFavourites,
  setFavouritesError,
  setFavouritesLoading,
} from "./store/favouritesSlice.js";

// Top-level router table mapping every frontend URL path to its page component.
// All routes are nested inside the pathless <Route element={<Layout />}> so the shared
// header/navbar renders on every page; ProtectedRoute and HostRoute guard auth/host routes.
function App() {
  const dispatch = useDispatch();
  // Read auth state so we know when the initial session check finishes and
  // when a user is logged in (either after login or after a page refresh).
  const checked = useSelector((state) => state.auth.checked);
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const userId = useSelector((state) => state.auth.user?._id);
  const reloadCount = useSelector((state) => state.favourites.reloadCount);

  // Run once when the app loads (including after a browser refresh) to ask Express
  // if the user already has a valid session cookie and restore it into Redux.
  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me");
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

    checkAuth();
  }, [dispatch]);

  // Whenever a user (guest or host) signs in, has their session restored on refresh, or clicks
  // retry (which increments reloadCount), load their saved favourites into Redux so heart
  // buttons and the Favourites page share the same fetch, loading/error state, and stale-response cleanup.
  useEffect(() => {
    // Any logged-in user (guest or host) has their own favourites list; skip when logged out
    if (!isLoggedIn || !userId) {
      return;
    }

    // Track whether this effect has been cleaned up (e.g., user logged out or switched
    // accounts) so a slow response from the previous user cannot overwrite Redux state.
    let ignore = false;
    // AbortController cancels the in-flight HTTP request if the user changes mid-fetch
    const controller = new AbortController();

    async function loadFavourites() {
      dispatch(setFavouritesLoading());

      try {
        const res = await fetch("/api/favourites", {
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));

        // Stop if the user logged out or changed while the request was in flight
        if (ignore) {
          return;
        }

        if (!res.ok) {
          dispatch(
            setFavouritesError(data.message || "Could not load favourites."),
          );
          return;
        }

        // Save the populated homes array into Redux so all pages share the same list
        dispatch(setFavourites(Array.isArray(data.homes) ? data.homes : []));
      } catch (err) {
        // Ignore expected aborts or responses from an outdated user session
        if (ignore || err.name === "AbortError") {
          return;
        }
        dispatch(setFavouritesError("Could not load favourites."));
      }
    }

    loadFavourites();

    // Cleanup runs on logout, account switch, or unmount to ignore stale responses
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [dispatch, isLoggedIn, userId, reloadCount]);

  // Wait until the initial session check finishes before rendering routes.
  // This prevents protected routes (added in Phase 7) from redirecting a
  // logged-in user to /login while /api/auth/me is still in flight.
  if (!checked) {
    return <p>Loading...</p>;
  }

  return (
    <Routes>
      {/* Pathless layout route: renders Layout (navbar + <Outlet />) around whichever child route matches */}
      <Route element={<Layout />}>
        {/* Redirect the root URL (/) to /home using replace so Back navigation isn't trapped */}
        <Route path="/" element={<Navigate to="/home" replace />} />

        {/* Home detail page: accessible in both Traveller and Host modes (e.g. Details link on host cards) */}
        <Route path="/home/:homeId" element={<HomeDetailPage />} />

        {/* Traveller routes: redirects hosts currently in Host mode to /host/host-home-list */}
        <Route element={<TravellerOnlyRoute />}>
          <Route path="/home" element={<HomeListPage />} />

          {/* Protected traveller routes (must also be logged in; redirects to /login otherwise) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/favourites" element={<FavouritesPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/reserve/:homeId" element={<ReservePage />} />
          </Route>
        </Route>

        {/* Logged-out only routes: redirects already authenticated users to /home */}
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
        </Route>

        {/* Protected routes available in both Traveller and Host modes */}
        <Route element={<ProtectedRoute />}>
          {/* Temporary placeholder route for the logged-in user's profile page */}
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Host-only routes (must be logged in with role === "host"; HostRoute redirects
            to /login if logged out or renders a 403 message for non-hosts).
            Both /host/add-home and /host/edit-home/:homeId share HomeFormPage. */}
        <Route element={<HostRoute />}>
          <Route path="/host/host-home-list" element={<HostHomeListPage />} />
          <Route path="/host/bookings" element={<HostBookingsPage />} />
          <Route path="/host/add-home" element={<HomeFormPage />} />
          <Route path="/host/edit-home/:homeId" element={<HomeFormPage />} />
          <Route path="/host/home-added" element={<HomeAddedPage />} />
        </Route>

        {/* Catch-all route for any unknown URL */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;

/*
================================================================================
NOTES: <Route path="/" element={<Navigate to="/home" replace />} />
================================================================================

Overall meaning:
When a visitor opens the root URL (http://localhost:5173/), React Router
immediately redirects them to /home (http://localhost:5173/home) and replaces
"/" in the browser history instead of adding a duplicate history entry.

Word-by-word breakdown:
1. <Route ... />
   A component from react-router-dom that defines one rule: "when the browser
   URL matches `path`, render `element`." The trailing /> closes the JSX tag
   because it has no child routes inside it.

2. path="/"
   A prop on <Route> telling React Router which URL to match. "/" is the root
   path of the site (for example, http://localhost:5173/).

3. element={ ... }
   A prop on <Route> specifying what React element to render when `path`
   matches. Curly braces { ... } in JSX mean "evaluate the JavaScript
   expression inside."

4. <Navigate ... />
   A built-in component from react-router-dom. As soon as React renders
   <Navigate>, it changes the browser's current URL (client-side, without
   reloading the page).

5. to="/home"
   A prop on <Navigate> specifying the destination URL to redirect to (/home).

6. replace
   A boolean prop on <Navigate> (shorthand for replace={true}).
   - Without replace: browser history becomes [previous page] -> "/" -> "/home".
     Clicking Back from /home would go back to "/", which would immediately
     bounce you forward to /home again (trapping the Back button).
   - With replace: "/home" overwrites "/" in history ([previous page] -> "/home"),
     so the Back button works naturally.

================================================================================
NOTES: Expressions vs. Statements inside JSX { ... }
================================================================================

In JavaScript (and React JSX):
- An expression is any piece of code that produces a value (like 5, "hello",
  user.name, a + b, isLoggedIn ? "Yes" : "No", or homes.map(...)).
  Because { ... } in JSX is meant to render or pass a value, React needs
  something that evaluates to a value.
- A statement is an instruction that performs an action (like if (...) { ... },
  for (...) { ... }, or let x = 1;). It does not produce a value on its own.

What breaks vs. what works in JSX:

Invalid (statement inside {}):
  // SyntaxError: `if` is a statement, not a value
  <div>
    {if (isLoggedIn) { return <p>Welcome</p>; }}
  </div>

  // SyntaxError: `for` is a statement, not a value
  <ul>
    {for (let i = 0; i < homes.length; i++) { ... }}
  </ul>

Valid (expression inside {}):
  // Ternary (? :) produces a value
  <div>
    {isLoggedIn ? <p>Welcome</p> : <p>Please log in</p>}
  </div>

  // && produces either false (renders nothing) or the JSX element
  <div>
    {isLoggedIn && <button>Logout</button>}
  </div>

  // .map() produces an array of JSX elements (a value)
  <ul>
    {homes.map((home) => (
      <li key={home._id}>{home.name}</li>
    ))}
  </ul>

If you ever do want to use a normal `if` or `for` loop, just put it above
`return (...)` in your component function, store the result in a variable,
and then put {myVariable} inside the JSX.
*/
