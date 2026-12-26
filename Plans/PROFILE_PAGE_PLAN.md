# Profile Page Implementation Plan

Complete `ProfilePage` to display all logged-in user information from Redux auth state, show an activity summary using existing endpoints/Redux state, and allow users to edit their profile details and change their password.

- [✅] **Step 1 — Backend validators (`validators/authValidator.js`)**
  - Add `updateProfileValidation` (`firstName`, `lastName`, `phone`) matching the existing signup rules.
  - Add `changePasswordValidation` (`currentPassword`, `newPassword`, `confirmNewPassword`).

- [✅] **Step 2 — Backend profile & password endpoints (`controllers/api/authApiController.js`, `routes/api/authApiRouter.js`)**
  - Add `PATCH /api/auth/profile` (`isAuth` + `updateProfileValidation`): updates `firstName`, `lastName`, and `phone` in MongoDB, updates `req.session.user`, calls `req.session.save(...)`, and returns `{ user: req.session.user }`.
  - Add `PATCH /api/auth/password` (`isAuth` + `changePasswordValidation`): verifies `currentPassword` with `bcrypt.compare`, hashes `newPassword` (12 rounds), saves to MongoDB, and returns a JSON success message.

- [✅] **Step 3 — Redux `updateUser` action (`client/src/store/authSlice.js`)**
  - Add a simple `updateUser` reducer to update `state.auth.user` after editing profile info without resetting a host's active `viewMode`.

- [✅] **Step 4 — User info & activity summary (`client/src/pages/ProfilePage.jsx`)**
  - Read user details directly from Redux (`state.auth.user`) and display an initials avatar, full name, role badge (`Host` / `Guest`), email, phone number, and account role.
  - Show an Activity Summary using existing sources: **Favourites** count from Redux (`state.favourites.items.length`), **Bookings** count from `GET /api/bookings`, and **Hosted Homes** count (for hosts) from `GET /api/host/homes`.

- [✅] **Step 5 — Edit Profile form (`client/src/pages/ProfilePage.jsx`)**
  - Add a toggleable **Edit Profile** form (`firstName`, `lastName`, `phone`, with `email` shown read-only) calling `PATCH /api/auth/profile`, updating Redux with `updateUser`, and showing loading/error/success states.

- [✅] **Step 6 — Change Password form (`client/src/pages/ProfilePage.jsx`)**
  - Add a toggleable **Change Password** form (`currentPassword`, `newPassword`, `confirmNewPassword`) calling `PATCH /api/auth/password` with loading/error/success states.

- [✅] **Step 7 — Styling (`client/src/pages/ProfilePage.module.css`)**
  - Style the avatar header, role badge, activity summary cards, account details list, and collapsible Edit Profile / Change Password forms in the StayNest rose & slate theme.

- [✅] **Step 8 — Verification**
  - Run `npm --prefix client run build` to verify the frontend builds cleanly and share a quick manual test checklist.
