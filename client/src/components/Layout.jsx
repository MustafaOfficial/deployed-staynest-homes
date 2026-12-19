import { Outlet, ScrollRestoration, useNavigation } from "react-router-dom";
import Navbar from "./Navbar.jsx";

// Shared page wrapper rendered around every route nested under <Route element={<Layout />}>.
// Renders the persistent <Navbar /> above <Outlet />, which swaps in whichever child
// page component matches the current URL.
function Layout() {
  const navigation = useNavigation();
  return (
    <>
      <Navbar />
      {navigation.state === "loading" && <progress aria-label="Loading page" />}
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

export default Layout;
