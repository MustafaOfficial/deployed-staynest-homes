# Deployment Readiness Assessment & Plan

**Verdict:** **Not ready for deployment.** Several issues will cause startup failures, expose credentials, lose uploaded files, or cause runtime/security bugs in production.

---

## Blocking Issues Found

### 1. Startup & Runtime Configuration
- **Broken `start` script (`package.json`):** `"start": "nodemon app.js"`, while `nodemon` is not listed in `dependencies` or `devDependencies`. Production platforms execute `npm start` and will fail immediately. `"main"` also points to `index.js` instead of `app.js`.
- **Hardcoded port (`app.js`):** `app.listen(3001, ...)` ignores `process.env.PORT`, which cloud hosting providers require to route traffic.
- **Missing `.gitignore` and `.env` setup:** There is no `.gitignore` or `.env` configuration in the project root, risking committing `node_modules/`, `uploads/`, and environment secrets.

### 2. Exposed Secrets & Session Configuration
- **Hardcoded MongoDB Atlas credentials (`app.js`, `utils/db.js`):** The MongoDB Atlas URI with credentials (`mongodb+srv://root:root@homescluster.xwndjiz.mongodb.net/airbnb`) is hardcoded in source files. *(Rotate the database password after moving it to environment variables.)*
- **Hardcoded session secret & missing production cookie settings (`app.js`):** Uses `"This-is-just-a-test=secret=string"`, lacks `app.set("trust proxy", 1)` for HTTPS behind a reverse proxy, and lacks secure cookie flags (`httpOnly`, `secure`, `sameSite`).

### 3. File Uploads & Ephemeral Filesystems
- **Local disk storage (`app.js`):** `multer.diskStorage` writes uploaded photos to `./uploads`. On PaaS hosts with ephemeral filesystems (e.g., Render without a persistent disk, Heroku, Railway without a volume, serverless hosts), uploaded files are wiped on every restart or redeploy.
- **Missing `uploads/` directory creation:** If `uploads/` is gitignored and does not exist on a fresh server, Multer disk writes will fail unless created on startup.
- **Missing upload limits & error handling (`app.js`):** No `limits: { fileSize: ... }` is configured on Multer, and errors from `storage.filename` have no Express error-handling middleware.

### 4. Security & Authorization Gaps
- **Sensitive request logging (`app.js`):** The `console.table` middleware logs `req.body` on every request, including plaintext passwords on `/login` and `/signup`.
- **Missing role/ownership enforcement (`app.js`, `controllers/hostController.js`):** Access control only checks `req.session.isLoggedIn`, not `req.session.user.role === "host"`, so any logged-in `guest` can access `/host/*` routes (`add-home`, `edit-home`, `delete-home`).
- **Disabled signup validation & visible password inputs (`validators/authValidator.js`, `views/auth/signup.ejs`):** Email format validation (`.isEmail()`, `.normalizeEmail()`) and password strength/length checks are commented out, and `signup.ejs` uses `type="text"` for password and confirm-password inputs.

### 5. Application Bugs & Unhandled Errors
- **`controllers/hostController.js`:**
  - `home.save()` in `postAddHome` is not awaited before rendering `host/homeAdded`.
  - `addedHomes` is imported from `Models/home` (which does not export it) and logged as `undefined`.
  - `getEditHome` redirects to `"host/host-home=list"` (typo `=` and missing leading `/`) when a home is not found.
  - `postEditHome` does not handle a missing `home` document and sends no response in `.catch()`.
- **`controllers/storeController.js`:** Missing `.catch()` / `try-catch` error handling in `getHome`, `getBookings`, `getHomeDetail`, and `getFavourites` (e.g., an invalid `homeId` in `/home/:homeId` causes an unhandled rejection).
- **`controllers/authController.js`:** `bcrypt.hash` in `postSignup` is outside `try/catch`.
- **`views/store/home-detail.ejs`:** The "Reserve Now" link points to `/reserve/<%= home._id %>`, which has no route handler and returns 404.
- **`views/store/index.ejs`:** `GET /` redirects unauthenticated users to `/login` (since `/` is not in `publicPaths`) and renders a placeholder with malformed HTML (`<h1>Here are your <b>Homes Index</h1></b></h1>`).
- **`views/host/edit-home.ejs`:** Line 30 uses `<%hasPhoto?'hidden': ... %>` without `=`, so the class string is never output.

---

## Plan to Make the Project Deployment-Ready

1. **Fix package scripts & environment configuration**
   - Update `package.json` (`"main": "app.js"`, `"start": "node app.js"`, `"dev": "nodemon app.js"`, add `dotenv` if needed for local dev, and add a `build` script for Tailwind CSS).
   - Create `.gitignore` (excluding `node_modules/`, `.env`, and uploaded files) and `.env.example`.
   - Move `MONGO_URL`, `SESSION_SECRET`, and `PORT` to `process.env` in `app.js` and clean up or remove unused `utils/db.js`.

2. **Harden Express, sessions, & file upload handling**
   - Configure `app.set("trust proxy", 1)` and production-safe session cookie options.
   - Remove or gate `console.table` request-body logging so credentials are never logged.
   - Ensure `uploads/` is created on startup (or migrate uploads to cloud object storage such as Cloudinary/S3 if deploying to an ephemeral filesystem).
   - Add Multer `fileSize` limits and a global Express error-handling middleware.

3. **Fix authorization, validation, & controller bugs**
   - Enforce `role === "host"` middleware on `/host/*` routes (and appropriate ownership/guest checks).
   - Re-enable email and password validation in `validators/authValidator.js` and switch `signup.ejs` password fields to `type="password"`.
   - Fix the unawaited `home.save()`, redirect typo, `undefined` `addedHomes` references, EJS `<%=` typo, and add proper `try/catch` / `next(err)` error handling across controllers.

4. **Verify in production mode**
   - Build Tailwind CSS (`public/output.css`), run `npm start` with `NODE_ENV=production`, and verify auth, host CRUD, file upload, and error-handling flows.
