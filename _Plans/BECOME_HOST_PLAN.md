# Become a Host Implementation Plan

Allow logged-in guest accounts to perform a one-time upgrade to a Host account (`role: "host"`) from `ProfilePage`, using a confirmation dialog before calling `PATCH /api/auth/become-host`.

- [✅] **Step 1 — Backend `PATCH /api/auth/become-host` endpoint**
  - Add `patchBecomeHost` to `controllers/api/authApiController.js`: updates the logged-in user's `role` to `"host"` in MongoDB, updates `req.session.user.role = "host"`, explicitly calls `req.session.save(...)`, and returns `{ user: req.session.user }`.
  - Register `PATCH /become-host` protected by `isAuth` in `routes/api/authApiRouter.js`.

- [✅] **Step 2 — "Become a Host" button & confirmation dialog in `ProfilePage`**
  - Update `client/src/pages/ProfilePage.jsx` to read `user` from Redux (`state.auth.user`).
  - Show a **"Become a Host"** button only when `user?.role === "guest"`.
  - Clicking it opens a confirmation dialog with:
    > *"Switch your account to a Host account? You'll be able to list homes and manage bookings, and you can switch back to Traveller mode anytime."*
  - Two buttons: **Cancel** (closes dialog) and **Yes, become a host** (calls `PATCH /api/auth/become-host`, dispatches `setAuth({ isLoggedIn: true, user: data.user })`, and navigates to `/host/host-home-list`).
  - Handle loading (`upgrading`) and inline error states if the request fails.

- [✅] **Step 3 — Style the button and confirmation dialog**
  - Update `client/src/pages/ProfilePage.module.css` with styles for the **Become a Host** button, modal backdrop, dialog card, action buttons, and error text, matching the existing StayNest palette.

- [✅] **Step 4 — Verification**
  - Run the React client build (`npm --prefix client run build`) to confirm there are no syntax/import errors.
  - Provide a quick manual test checklist (guest login -> `/profile` -> Become a Host -> confirm -> lands on `/host/host-home-list` -> Navbar shows "Switch to Traveller" -> persists after refresh).
