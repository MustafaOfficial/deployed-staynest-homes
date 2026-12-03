# StayNest Homes — Deployment Readiness Plan

## Overview
Step-by-step checklist to resolve all blocking issues identified in `DEPLOYMENT_READINESS.md` and prepare the application for production deployment.

> **Upload Strategy Decision:** Keep local `uploads/` storage with automatic startup directory creation for now (instead of migrating to Cloudinary/S3).

---

## Progress Summary

| # | Phase | Status | Files |
|---|-------|--------|-------|
| 1 | Package Scripts & Environment Configuration | ✅ DONE | `package.json`, `.gitignore`, `.env.example`, `.env`, `app.js`, `utils/db.js` (removed) |
| 2 | Express, Sessions & Local Upload Hardening | ✅ DONE | `app.js` |
| 3 | Authorization & Validation Fixes | ✅ DONE | `app.js`, `validators/authValidator.js`, `views/auth/signup.ejs` |
| 4 | Controller & View Bug Fixes | ✅ DONE | `Models/home.js`, `controllers/hostController.js`, `controllers/storeController.js`, `controllers/authController.js`, `routes/storeRouter.js`, `views/host/edit-home.ejs`, `views/store/index.ejs`, `views/store/reserve.ejs`, `views/store/bookings.ejs` |
| 5 | Production Build & Verification | ✅ DONE | `public/output.css`, `app.js` |

*(Legend: `✅ DONE` / `[x]` = Completed, `⬜ PENDING` / `[ ]` = Not started)*

---

## Step-by-Step Checklist

### Step 1: Package Scripts & Environment Configuration
- [x] **Update `package.json`:**
  - Set `"main": "app.js"`.
  - Change `"start": "nodemon app.js"` to `"start": "node app.js"`.
  - Add `"dev": "nodemon app.js"` (and `nodemon` in `devDependencies`).
  - Add `"build": "tailwindcss -i ./views/input.css -o ./public/output.css --minify"`.
  - Add `dotenv` dependency.
- [x] **Create `.gitignore`:** Exclude `node_modules/`, `.env`, `.env.*` (except `.env.example`), `uploads/`, logs, and OS/editor artifacts.
- [x] **Create `.env.example` & local `.env`:** Document and configure `PORT`, `MONGO_URL`, `SESSION_SECRET`, and `NODE_ENV`.
- [x] **Move secrets & port to `process.env` in `app.js`:**
  - Replace hardcoded `MONGO_URL` with `process.env.MONGO_URL` (with startup check).
  - Replace hardcoded session secret with `process.env.SESSION_SECRET` (with startup check).
  - Replace hardcoded port `3001` with `process.env.PORT || 3001`.
- [x] **Clean up `utils/db.js`:** Removed unused `utils/db.js` containing hardcoded MongoDB Atlas credentials. *(Manual follow-up: rotate the MongoDB Atlas password in Atlas and update `.env` / hosting env vars.)*

---

### Step 2: Express, Sessions & Local Upload Hardening (`app.js`)
- [x] **Configure proxy & production session cookies:**
  - Added `app.set("trust proxy", 1)`.
  - Configured `cookie` options: `httpOnly: true`, `secure: process.env.NODE_ENV === "production"`, `sameSite: "lax"`, `maxAge`.
- [x] **Remove sensitive request-body logging:**
  - Removed the `console.table` middleware logging `req.body`; gated minimal `METHOD /path` logging to non-production.
- [x] **Ensure `uploads/` exists on startup:**
  - Added `fs.mkdirSync(uploadDir, { recursive: true })` before configuring `multer.diskStorage`.
- [x] **Add Multer upload limits & global error middleware:**
  - Added `limits: { fileSize: 5 * 1024 * 1024 }` to `multer(...)`.
  - Added a global Express error-handling middleware `(err, req, res, next)` handling Multer errors and general server errors.

---

### Step 3: Authorization & Validation Fixes
- [x] **Enforce host role on `/host/*` routes (`app.js`):**
  - Added `requireHost` middleware checking `req.session.user?.role !== "host"` (returns HTTP `403`) on `/host`.
- [x] **Re-enable signup validation (`validators/authValidator.js`):**
  - Re-enabled `.isEmail()` and `.normalizeEmail()` on `email` (with `.bail()`).
  - Re-enabled password strength/length checks (`min: 8`, uppercase, number, special character, no spaces).
- [x] **Hide password inputs (`views/auth/signup.ejs`):**
  - Changed `type="text"` to `type="password"` on `password` and `confirmPassword`.

---

### Step 4: Controller & View Bug Fixes
- [x] **Fix `controllers/hostController.js`:**
  - Removed `addedHomes` import and `console.log(addedHomes)` calls.
  - Awaited `home.save()` in `postAddHome` before rendering `host/homeAdded`, with error cleanup/forwarding.
  - Fixed `getEditHome` redirect typo `"host/host-home=list"` → `"/host/host-home-list"` and added `isValidObjectId` + `try/catch`.
  - Handled missing `home` / invalid IDs in `postEditHome` and forwarded errors via `next(err)`.
  - Added `.catch(next)` in `getHostHomeList` and `try/catch` in `postDeleteHome`.
- [x] **Fix `controllers/storeController.js` & `routes/storeRouter.js`:**
  - Updated `getIndex` to redirect `/` → `/home`.
  - Added `.catch(next)` / `try/catch` and `mongoose.isValidObjectId` checks in `getHome`, `getBookings`, `getHomeDetail`, `getFavourites`, `postAddToFavourites`, and `postRemoveFromFavorites`.
  - Implemented `getReserve` and `GET /reserve/:homeId` route.
- [x] **Fix `controllers/authController.js`:**
  - Wrapped `bcrypt.hash` and `user.save()` inside `try/catch` in `postSignup`.
- [x] **Fix `Models/home.js`:**
  - Removed duplicate `deletePhoto` require.
- [x] **Fix views (`edit-home.ejs`, `index.ejs`, `reserve.ejs`, `bookings.ejs`):**
  - Fixed `<%hasPhoto?... %>` → `<%= hasPhoto ? ... %>` in `views/host/edit-home.ejs`.
  - Fixed malformed HTML in `views/store/index.ejs` and `views/store/bookings.ejs`.
  - Populated `views/store/reserve.ejs` for the `/reserve/:homeId` route.

---

### Step 5: Production Build & Verification
- [x] **Build Tailwind CSS:** Ran `npm run build` and updated `public/output.css`.
- [x] **Syntax & production startup check:** Ran `node --check` on modified JS files and verified `npm start` with `NODE_ENV=production` (`uploads/` present, `GET /` → `302 /home`, `GET /home` → `200`, `GET /signup` → `200` with masked password inputs, `POST /signup` invalid input → `422` without logging request body, `GET /host/add-home` unauthenticated → `302 /login`, `GET /home/not-a-valid-object-id` → `302 /home`).
- [ ] **Manual post-deployment checks (user action):**
  - Rotate the MongoDB Atlas password (since it was previously hardcoded in git/source) and set `MONGO_URL`, `SESSION_SECRET`, and `NODE_ENV=production` in your hosting platform's environment variables.
  - Perform an end-to-end authenticated test in the browser for guest vs. host role access (`/host/*`) and image upload/edit/delete over HTTPS.
