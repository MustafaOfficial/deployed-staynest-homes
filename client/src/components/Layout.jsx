import { Outlet } from "react-router-dom";

// Shared page wrapper rendered around every route nested under <Route element={<Layout />}>.
// Phase 5 will replace the temporary "Navbar here" element with the real <Navbar /> component,
// while <Outlet /> renders whichever child page component matches the current URL.
function Layout() {
  return (
    <>
      <div>Navbar here</div>
      <Outlet />
    </>
  );
}

export default Layout;

