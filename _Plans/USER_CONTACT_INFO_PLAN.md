# User Phone Number & Contact Info Plan

Collect a required digits-only phone number during user registration, backfill existing users in MongoDB, show the home owner's phone number and email on `HomeDetailPage` (for logged-in users only), and show the guest's phone number and email on `HostBookingsPage` so hosts and guests can contact each other.

## How we will work

- **One step per response.** Complete one step, explain what changed and why, mark it `- [✅]`, and stop for review (reply `n` or `next` to continue).
- **Keep it simple.** Use straightforward Mongoose schema rules, `express-validator`, React Hook Form, Redux `auth` state, and plain CSS Modules, with detailed comments on all new or changed code.

## Agreed decisions

| Topic | Choice |
| --- | --- |
| Signup phone validation | Required, **digits only** (`10–15` digits, no spaces or dashes) |
| Existing users in MongoDB | Make `phone` **required** in `Models/user.js` + include a one-time backfill script (`scripts/backfillUserPhones.js`) |
| Home Detail visibility | Visible **only to logged-in users** (backend omits `email`/`phone` when logged out; UI shows a `"Log in to view host contact"` prompt) |
| Display layout & links | Clean **Host Contact box** below the chips on `HomeDetailPage` + **guest contact lines** on `HostBookingsPage`, both with clickable `tel:` and `mailto:` links |

---

## Implementation Steps

- [✅] **1. Add required `phone` field to the User model (`Models/user.js`).**
  - **Goal:** Store each user's phone number in MongoDB as a validated `10–15` digit string (using `String` rather than `Number` so leading zeros like `0300...` are preserved).
  - **Files:** `Models/user.js`
  - **Do:** Add a `phone` field to `userSchema` with `type: String`, `required: [true, "Phone number is required"]`, `trim: true`, and `match: [/^\d{10,15}$/, "Phone number must be 10 to 15 digits"]`, with clear comments.
  - **Check:** Run `node --check Models/user.js`.

- [✅] **2. Create one-time backfill script for existing users (`scripts/backfillUserPhones.js`).**
  - **Goal:** Populate a valid `10–15` digit phone number on legacy `User` documents that were created before `phone` became required, so existing accounts work smoothly with future saves and contact displays.
  - **Files:** `scripts/backfillUserPhones.js`
  - **Do:** Follow the same pattern as `scripts/backfillHomeOwners.js`:
    - Accept a default `10–15` digit phone number as a CLI argument (`node scripts/backfillUserPhones.js 0000000000`).
    - If no argument is passed, list all users missing `phone` and print usage instructions without modifying data.
    - When a valid digits-only number is passed, update only users where `phone` is missing, `null`, or `""` using `User.updateMany` (safe to re-run).
  - **Check:** Run `node --check scripts/backfillUserPhones.js`.

- [✅] **3. Validate and save `phone` on Signup & include it in session (`validators/authValidator.js`, `controllers/api/authApiController.js`).**
  - **Goal:** Enforce digits-only phone validation on `POST /api/auth/signup`, persist `phone` on the new `User`, and include `phone` in `req.session.user` on login.
  - **Files:** `validators/authValidator.js`, `controllers/api/authApiController.js`
  - **Do:**
    - In `signupValidation`, add a `phone` validator: `.trim().notEmpty().withMessage("Phone number is required").bail().matches(/^\d{10,15}$/).withMessage("Phone number must be 10 to 15 digits (numbers only)")`.
    - In `postSignup`, pass `phone: req.body.phone` when creating `new User(...)`.
    - In `postLogin`, include `phone: user.phone || ""` on `req.session.user`.
  - **Check:** Run `node --check validators/authValidator.js` and `node --check controllers/api/authApiController.js`.

- [✅] **4. Add Phone Number input to the Signup form (`client/src/pages/SignupPage.jsx`).**
  - **Goal:** Let users enter their phone number during registration with instant client-side validation and server-side error mapping.
  - **Files:** `client/src/pages/SignupPage.jsx`
  - **Do:**
    - Add `"phone"` to `knownFields` in `onSubmit` so 422 server errors appear right under the phone input.
    - Add a `Phone Number` field (`type="tel"`, `inputMode="numeric"`, `id="phone"`) below Email Address using React Hook Form rules: `required: "Phone number is required"` and `pattern: { value: /^\d{10,15}$/, message: "Phone number must be 10 to 15 digits (numbers only)" }`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.

- [✅] **5. Conditionally populate host `email` and `phone` in Home Detail API (`controllers/api/homesApiController.js`).**
  - **Goal:** Send the host's `email` and `phone` on `GET /api/homes/:homeId` **only** when the requester has an active logged-in session, keeping contact info off the wire for logged-out visitors.
  - **Files:** `controllers/api/homesApiController.js`
  - **Do:**
    - Inside `getHomeById`, check `const isLoggedIn = Boolean(req.session?.isLoggedIn && req.session?.user)`.
    - Populate `host` with `"firstName lastName email phone"` when logged in, or `"firstName lastName"` when logged out.
    - Keep `getHomes` (`GET /api/homes`) unchanged (`"firstName lastName"`) since cards do not display contact info.
  - **Check:** Run `node --check controllers/api/homesApiController.js`.

- [✅] **6. Display Host Contact box (or login prompt) on Home Detail Page (`client/src/pages/HomeDetailPage.jsx`, `client/src/pages/HomeDetailPage.module.css`).**
  - **Goal:** Show a clean "Host Contact" box below the info chips with clickable `tel:` phone and `mailto:` email links for logged-in users, or a `"Log in to view host contact"` prompt linking to `/login` when logged out.
  - **Files:** `client/src/pages/HomeDetailPage.jsx`, `client/src/pages/HomeDetailPage.module.css`
  - **Do:**
    - Read `isLoggedIn` from Redux (`useSelector((state) => state.auth.isLoggedIn)`) and include `isLoggedIn` in the `useEffect` dependency array so logging in/out refreshes the contact info automatically.
    - Render a compact contact card below `chipsRow`:
      - When `isLoggedIn`: show phone (`<a href="tel:...">`) and email (`<a href="mailto:...">`) with icons, falling back safely to `"Not provided"` if a field is missing.
      - When logged out: show a subtle prompt with a `<Link to="/login">Log in</Link>` link to view host contact details.
    - Add matching styles in `HomeDetailPage.module.css`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.

- [✅] **7. Populate guest `email` and `phone` in Host Bookings API (`controllers/api/hostApiController.js`).**
  - **Goal:** Include each booking guest's `email` and `phone` in `GET /api/host/bookings` so hosts can reach guests who booked their homes.
  - **Files:** `controllers/api/hostApiController.js`
  - **Do:** Update `.populate("guest", "firstName lastName")` in `getHostBookings` to `.populate("guest", "firstName lastName email phone")` and update the inline comment explaining why.
  - **Check:** Run `node --check controllers/api/hostApiController.js`.

- [✅] **8. Show guest phone & email on Host Bookings Page (`client/src/pages/HostBookingsPage.jsx`, `client/src/pages/BookingsPage.module.css`).**
  - **Goal:** Display the guest's clickable phone number (`tel:`) and email (`mailto:`) directly on each host booking card so the host can easily contact the guest.
  - **Files:** `client/src/pages/HostBookingsPage.jsx`, `client/src/pages/BookingsPage.module.css`
  - **Do:**
    - Extract `guestEmail` and `guestPhone` safely from `booking.guest`.
    - Right below the `Guest:` name line inside `renderBookingCard`, render a clean guest contact section with clickable `tel:` and `mailto:` links (and a `"Not provided"` fallback if missing).
    - Add simple contact line and link styles in `BookingsPage.module.css`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.
