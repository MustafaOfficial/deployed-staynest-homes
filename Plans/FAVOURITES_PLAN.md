# Keep favourites in sync

The homepage, property details, and Favourites page should all show the guest's saved homes after navigation and refresh. MongoDB stores the list and Redux shares it across React components.

Complete one step per response and stop for review.

- [✅] **1. Update the Redux slice.** Add a saved home only once per `_id` and clear the list on `clearAuth`. Checks passed for loading, adding, duplicate handling, removal, and logout.
- [✅] **2. Load the guest's favourites.** Fetch the list after login or session restoration. Handle loading and errors, and ignore stale responses after the user changes.
- [✅] **3. Connect the heart button.** Derive its saved state from Redux and dispatch the new action after a successful save. Prevent duplicate submissions and show failures.
- [✅] **4. Share the list with the Favourites page.** Remove the redundant initial fetch, keep the existing removal action, and handle loading and retry consistently.
- [✅] **5. Verify the flow.** Check saving, switching pages, refreshing, removing, signing out, and switching accounts. Run the frontend build and lint checks.

## Toggle the heart button

Allow guests to both save and remove a home directly from the heart button on the homepage and property details page.

- [✅] **1. Wire toggle requests in `FavouriteButton.jsx`.** Send `POST /api/favourites` (`addFavouriteItem`) when unsaved and `DELETE /api/favourites/:homeId` (`removeFavouriteItem`) when saved. Disable only while a request is in flight (`pending`) and show errors for both save and remove failures.
- [✅] **2. Polish toggle labels, accessibility, and saved styling.** Add `aria-pressed={saved}`, update `title` and in-flight text (`"Saving..."` / `"Removing..."`), and add a `.buttonSaved` style in `FavouriteButton.module.css`.
- [ ] **3. Verify the toggle flow.** Check toggling on and off across `/home`, `/home/:homeId`, and `/favourites`, rapid-click guard, failure messages, and run frontend lint and build checks.

## Allow hosts to use favourites too

Let any logged-in user (both guests and hosts) mark and unmark homes as favourites on `/home` and `/home/:homeId`, and view/manage them on `/favourites` using the existing `/api/favourites` routes and Redux `favouritesSlice`.

Complete one step per response and stop for review.

- [✅] **1. Load favourites into Redux for any logged-in user (`client/src/App.jsx`, `client/src/pages/FavouritesPage.jsx`).** Remove the `role !== "guest"` restriction in `App.jsx`'s favourites `useEffect` (so both guests and hosts fetch `/api/favourites` on login or refresh) and update `isLoading` in `FavouritesPage.jsx` to apply to any logged-in user. Check with `npm run lint --prefix client` and `npm run build --prefix client`.
- [✅] **2. Show Favourites in the navbar and heart button for hosts too (`client/src/components/Navbar.jsx`, `client/src/components/FavouriteButton.jsx`, `client/src/pages/HomeListPage.jsx`, `client/src/pages/HomeDetailPage.jsx`).** Display the `/favourites` nav link for any logged-in user (guest or host), update `FavouriteButton.jsx` to render whenever `isLoggedIn` is true, and update guest-only comments. Check with `npm run lint --prefix client` and `npm run build --prefix client`.
- [✅] **3. Verify host and guest favourites end-to-end.** Check toggling favourites on/off across `/home`, `/home/:homeId`, and `/favourites` for both hosts and guests, logout/account switch cleanup, and run frontend lint and build checks.
