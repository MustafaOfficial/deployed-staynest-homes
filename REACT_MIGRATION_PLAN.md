# StayNest Homes — EJS + Tailwind ➜ React + CSS Modules

A small-step plan for moving the frontend from EJS templates to a React app.
The Express + MongoDB backend stays. It just starts sending **JSON** instead of HTML pages.

---

## How we will work

1. **One step per response.** I do exactly one step, explain what changed and why, then **stop**.
2. You review it, test it with the **Check** line, and reply **"next"** (or ask questions) before I continue.
3. Every step has: **Goal** → **Files** → **Do** → **Check**.
4. **Keep it simple.** No production-only tricks: no caching layers, no custom hooks libraries, no refresh tokens, no TypeScript, no extra abstraction "just in case".
5. **The old EJS site keeps working** until Phase 14. The new `/api` routes are added _next to_ the old ones, so nothing breaks while we build.
6. **`views/` is never deleted, moved or overwritten.** It stays as a backup.
7. **Add detailed comments to new or changed code.** Every new file, function, or edited block should include clear comments explaining what it does and why, so it is easy to review and understand.

---

## Decisions (agreed)

| Topic            | Choice                                                             |
| ---------------- | ------------------------------------------------------------------ |
| Routing          | React Router (`react-router-dom`)                                  |
| Global state     | Redux Toolkit (`@reduxjs/toolkit` + `react-redux`)                 |
| API calls        | Raw native `fetch` directly (`api.js` kept for optional end refactor) |
| Language         | JavaScript (JSX), built with Vite                                  |
| Styling          | CSS Modules (`*.module.css`) + one small `global.css`              |
| Forms            | React Hook Form                                                    |
| API location     | Everything under `/api/...`                                        |
| Run / deploy     | Express serves the built React app (one server, one deploy)        |
| After converting | Keep `views/` as backup; remove EJS + Tailwind packages and config |

### What goes in Redux and what doesn't (to keep it simple)

- **Redux:** only data that **many pages** need: the logged-in user (`authSlice`) and favourites (`favouritesSlice`).
- **Not Redux:** data used by **one page only** (home list, home detail, host list). The page loads it with `useEffect` + `useState`.

---

## Big picture

```mermaid
flowchart LR
    subgraph DEV["Development: 2 terminals"]
        B1["Browser localhost:5173"] --> V["Vite dev server (React)"]
        V -- "proxy /api and /uploads" --> E1["Express localhost:3001"]
    end
    subgraph PROD["Production: 1 server"]
        B2["Browser"] --> E2["Express"]
        E2 --> D["client/dist (built React)"]
        E2 --> API["/api routes"]
        E2 --> UP["/uploads images"]
    end
    E1 --> M[("MongoDB")]
    API --> M
```

Because Vite **proxies** `/api` to Express, the browser thinks everything comes from one origin.
That means the **session cookie works as-is**, and we **don't need the `cors` package**.

---

## Target folder structure

```
deployed-staynest-homes/
├── app.js                      (updated: JSON API + serves React build)
├── middleware/
│   ├── isAuth.js               (new)
│   └── isHost.js               (new)
├── controllers/api/            (new: JSON controllers)
│   ├── authApiController.js
│   ├── homesApiController.js
│   ├── favouritesApiController.js
│   └── hostApiController.js
├── routes/api/                 (new: JSON routers)
│   ├── authApiRouter.js
│   ├── homesApiRouter.js
│   ├── favouritesApiRouter.js
│   └── hostApiRouter.js
├── views/                      (KEPT AS BACKUP, never touched)
└── client/                     (new: React app)
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js                  (kept untouched for optional refactor at the end)
        ├── styles/
        │   ├── global.css
        │   └── Form.module.css
        ├── store/
        │   ├── store.js
        │   ├── authSlice.js
        │   └── favouritesSlice.js
        ├── components/
        │   ├── Layout.jsx
        │   ├── Navbar.jsx            + Navbar.module.css
        │   ├── HomeCard.jsx          + HomeCard.module.css
        │   ├── FavouriteButton.jsx   + FavouriteButton.module.css
        │   ├── ProtectedRoute.jsx
        │   └── HostRoute.jsx
        └── pages/
            ├── HomeListPage.jsx      + HomeListPage.module.css
            ├── HomeDetailPage.jsx    + HomeDetailPage.module.css
            ├── LoginPage.jsx
            ├── SignupPage.jsx
            ├── FavouritesPage.jsx
            ├── BookingsPage.jsx
            ├── ReservePage.jsx       + ReservePage.module.css
            ├── HostHomeListPage.jsx
            ├── HomeFormPage.jsx      + HomeFormPage.module.css
            ├── HomeAddedPage.jsx
            └── NotFoundPage.jsx
```

---

## API contract (what the React app will call)

All responses are JSON. Errors always look like `{ "message": "..." }` or `{ "errors": [{ "msg": "...", "path": "email" }] }`.

| Method | Path                      | Who       | Request body                                                             | Success response       |
| ------ | ------------------------- | --------- | ------------------------------------------------------------------------ | ---------------------- |
| GET    | `/api/auth/me`            | anyone    | none                                                                     | `{ isLoggedIn, user }` |
| POST   | `/api/auth/login`         | anyone    | `{ email, password }`                                                    | `{ user }`             |
| POST   | `/api/auth/signup`        | anyone    | `{ firstName, lastName, email, password, confirmPassword, role, terms }` | `201 { message }`      |
| POST   | `/api/auth/logout`        | anyone    | none                                                                     | `{ message }`          |
| GET    | `/api/homes`              | anyone    | none                                                                     | `{ homes: [...] }`     |
| GET    | `/api/homes/:homeId`      | anyone    | none                                                                     | `{ home }`             |
| GET    | `/api/favourites`         | logged in | none                                                                     | `{ homes: [...] }`     |
| POST   | `/api/favourites`         | logged in | `{ homeId }`                                                             | `{ message }`          |
| DELETE | `/api/favourites/:homeId` | logged in | none                                                                     | `{ message }`          |
| GET    | `/api/host/homes`         | host      | none                                                                     | `{ homes: [...] }`     |
| POST   | `/api/host/homes`         | host      | **FormData**: `name, price, location, description, photoUrl (file)`      | `201 { home }`         |
| PUT    | `/api/host/homes/:homeId` | host      | **FormData**: same as above + `removePhoto`                              | `{ home }`             |
| DELETE | `/api/host/homes/:homeId` | host      | none                                                                     | `{ message }`          |

Status codes: `401` not logged in · `403` not a host · `404` not found · `422` validation failed · `400` bad upload · `500` server error.

> **Bookings / Reserve:** the current app keeps no booking data. The Bookings page is static text, and the Reserve page only shows one home. So there is **no bookings API**: Reserve reuses `GET /api/homes/:homeId`.

---

## How to test API steps (Phase 1, before React exists)

- **GET routes:** open the URL in the browser, e.g. `http://localhost:3001/api/homes`.
- **POST / PUT / DELETE routes:** use **Thunder Client** (VS Code extension), **Postman**, or PowerShell:

```powershell
# keeps the session cookie between calls
$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession

Invoke-RestMethod -Uri http://localhost:3001/api/auth/login -Method Post `
  -ContentType "application/json" `
  -Body '{"email":"you@example.com","password":"YourPass1!"}' -WebSession $s

Invoke-RestMethod -Uri http://localhost:3001/api/auth/me -WebSession $s
```

---

## Progress checklist

### Phase 0 — Preparation

- [✅] 0.1 Create a safety checkpoint

### Phase 1 — Backend: add JSON API (old EJS pages keep working)

- [✅] 1.1 Parse JSON request bodies
- [✅] 1.2 Let `/api` requests skip the old "redirect to /login" guard
- [✅] 1.3 Create `isAuth` middleware (JSON 401)
- [✅] 1.4 Create `isHost` middleware (JSON 403)
- [✅] 1.5 Auth API: `GET /api/auth/me`
- [✅] 1.6 Auth API: `POST /api/auth/login`
- [✅] 1.7 Auth API: `POST /api/auth/logout`
- [✅] 1.8 Auth API: `POST /api/auth/signup`
- [✅] 1.9 Homes API: `GET /api/homes`
- [✅] 1.10 Homes API: `GET /api/homes/:homeId`
- [✅] 1.11 Favourites API: `GET /api/favourites`
- [✅] 1.12 Favourites API: `POST /api/favourites`
- [✅] 1.13 Favourites API: `DELETE /api/favourites/:homeId`
- [✅] 1.14 Host API: `GET /api/host/homes`
- [✅] 1.15 Host API: `POST /api/host/homes` (with photo upload)
- [✅] 1.16 Host API: `PUT /api/host/homes/:homeId`
- [✅] 1.16a Create route-specific `middleware/uploadPhoto.js`
- [✅] 1.16b Attach `uploadPhoto` to host upload routes (`hostApiRouter.js` & `hostRouter.js`)
- [✅] 1.16c Remove global `multer` from `app.js` and update controller comments
- [✅] 1.17 Host API: `DELETE /api/host/homes/:homeId`
- [✅] 1.18 JSON 404 for unknown `/api` routes
- [✅] 1.19 JSON errors for `/api` in the error handler

### Phase 2 — Scaffold the React app

- [✅] 2.1 Create `client/` with Vite
- [✅] 2.2 Remove the Vite demo content
- [✅] 2.3 Add the Vite proxy to Express
- [✅] 2.4 Add `global.css`
- [✅] 2.5 Add the `api.js` fetch helper (kept untouched; pages/thunks use raw `fetch` for now)

### Phase 3 — Routing skeleton

- [✅] 3.1 Install React Router and wrap the app in `BrowserRouter`
- [✅] 3.2 Create empty placeholder pages
- [✅] 3.3 Define all routes in `App.jsx`
- [✅] 3.4 Add a `Layout` component with `<Outlet />`

### Phase 4 — Redux store + auth state

- [✅] 4.1 Install Redux Toolkit + React Redux
- [✅] 4.2 Create `authSlice` with plain state (no API yet)
- [✅] 4.3 Create the store and wrap the app in `<Provider>`
- [ ] 4.4 Add the `fetchMe` thunk
- [ ] 4.5 Call `fetchMe` when the app starts
- [ ] 4.6 Add the `login` and `logout` thunks

### Phase 5 — Navbar

- [ ] 5.1 Navbar markup + CSS Module (static links)
- [ ] 5.2 Show links based on login status and role
- [ ] 5.3 Highlight the active link with `NavLink`
- [ ] 5.4 Logout button

### Phase 6 — Login & Signup pages

- [ ] 6.1 Install React Hook Form + shared `Form.module.css`
- [ ] 6.2 Login form markup (no submit logic yet)
- [ ] 6.3 Login: connect React Hook Form + required-field rules
- [ ] 6.4 Login: submit, show server errors, redirect
- [ ] 6.5 Signup form markup
- [ ] 6.6 Signup: React Hook Form + browser-side rules
- [ ] 6.7 Signup: submit, show server errors per field, redirect

### Phase 7 — Route protection

- [ ] 7.1 `ProtectedRoute` (must be logged in)
- [ ] 7.2 `HostRoute` (must be a host)
- [ ] 7.3 Wrap the right routes in `App.jsx`

### Phase 8 — Home list & detail

- [ ] 8.1 `HomeCard` component (display only)
- [ ] 8.2 Home list page: load homes with `useEffect`
- [ ] 8.3 Home list page: grid, count badge, empty state
- [ ] 8.4 Fallback image when a photo fails to load
- [ ] 8.5 Home detail page: load one home
- [ ] 8.6 Home detail page: layout + styles

### Phase 9 — Favourites

- [ ] 9.1 Create `favouritesSlice` with `fetchFavourites`
- [ ] 9.2 Add `addFavourite` and `removeFavourite` thunks
- [ ] 9.3 `FavouriteButton` component (guests only)
- [ ] 9.4 Use `FavouriteButton` in `HomeCard` and the detail page
- [ ] 9.5 Favourites page with Remove buttons

### Phase 10 — Bookings & Reserve

- [ ] 10.1 Bookings page (static)
- [ ] 10.2 Reserve page

### Phase 11 — Host pages

- [ ] 11.1 Host home list page (load + show)
- [ ] 11.2 Host home list: Delete button
- [ ] 11.3 Home form page: markup for Add mode
- [ ] 11.4 Home form: React Hook Form + submit FormData (Add)
- [ ] 11.5 Home added page
- [ ] 11.6 Home form: Edit mode (load home, fill the form)
- [ ] 11.7 Home form: photo preview + Replace / Delete toggle
- [ ] 11.8 Home form: submit edits with `PUT`

### Phase 12 — 404 page

- [ ] 12.1 `NotFoundPage`

### Phase 13 — Serve React from Express

- [ ] 13.1 Build the React app
- [ ] 13.2 Express serves `client/dist`
- [ ] 13.3 Send unknown page URLs to React (`index.html`)
- [ ] 13.4 Update root `package.json` scripts and `nodemon.json`

### Phase 14 — Remove old EJS / Tailwind (`views/` stays)

- [ ] 14.1 Unmount the old EJS routers and old middleware in `app.js`
- [ ] 14.2 Remove the old EJS controllers and routers (you choose: delete or move to `backup/`)
- [ ] 14.3 Remove `view engine` / `views` settings from `app.js`
- [ ] 14.4 Uninstall `ejs`, `tailwindcss`, `autoprefixer`, `postcss`
- [ ] 14.5 Delete `tailwind.config.js`, the Tailwind scripts and `public/output.css`
- [ ] 14.6 Final full manual test
- [ ] 14.7 (Optional) Refactor raw `fetch` calls to use `client/src/api.js`

---

## Step details

### Phase 0 — Preparation

#### 0.1 Create a safety checkpoint

- **Goal:** be able to undo everything if needed.
- **Files:** none.
- **Do:** if the project uses git, commit the current state and create a branch such as `react-migration`. If not, copy the project folder somewhere safe.
- **Check:** `git status` is clean (or a backup copy exists).
- ⏸ **STOP**

---

### Phase 1 — Backend: add JSON API

> During this whole phase the old EJS site still works at `http://localhost:3001/home`.

#### 1.1 Parse JSON request bodies

- **Goal:** Express can read `req.body` when React sends JSON.
- **Files:** `app.js`
- **Do:** add `app.use(express.json());` next to the existing `express.urlencoded(...)` line.
- **Check:** the server starts, and the old site still works.
- ⏸ **STOP**

#### 1.2 Let `/api` requests skip the old login guard

- **Goal:** the old guard _redirects_ to `/login`, which is useless for `fetch`. API routes will do their own checks (next steps).
- **Files:** `app.js`
- **Do:** at the top of the existing guard middleware, add: if `req.path` starts with `/api`, call `next()` and return.
- **Check:** the old site behaves exactly the same.
- ⏸ **STOP**

#### 1.3 Create `isAuth` middleware

- **Goal:** a reusable check that answers `401 { message }` when nobody is logged in.
- **Files:** `middleware/isAuth.js` (new)
- **Do:** about 6 lines. If `req.session.isLoggedIn` is false, respond 401 with JSON; otherwise call `next()`.
- **Check:** nothing to test yet (not used until 1.11).
- ⏸ **STOP**

#### 1.4 Create `isHost` middleware

- **Goal:** answer `403 { message }` when the user is not a host.
- **Files:** `middleware/isHost.js` (new)
- **Do:** if `req.session.user?.role !== "host"`, respond 403 with JSON; otherwise call `next()`.
- **Check:** nothing to test yet (not used until 1.14).
- ⏸ **STOP**

#### 1.5 Auth API: `GET /api/auth/me`

- **Goal:** React can ask "who is logged in?" when the page loads.
- **Files:** `controllers/api/authApiController.js` (new), `routes/api/authApiRouter.js` (new), `app.js` (mount it at `/api/auth`).
- **Do:** `getMe` returns `{ isLoggedIn, user }` from the session (`user` is `null` when logged out).
- **Check:** open `http://localhost:3001/api/auth/me` and see `{"isLoggedIn":false,"user":null}`. Log in through the old EJS site, refresh, and see your user.
- ⏸ **STOP**

#### 1.6 Auth API: `POST /api/auth/login`

- **Goal:** log in with JSON instead of a form post plus redirect.
- **Files:** `authApiController.js`, `authApiRouter.js`
- **Do:** copy the logic of the existing `postLogin`, but:
  - replace `res.render(...)` with `res.status(xxx).json({ errors })`;
  - replace `res.redirect("/home")` with `res.json({ user })`;
  - reuse the existing `loginValidation`.
- **Check:** use the PowerShell snippet above. A wrong password gives 401 with errors. A correct one gives `{ user }`, and `/api/auth/me` then shows you logged in.
- ⏸ **STOP**

#### 1.7 Auth API: `POST /api/auth/logout`

- **Goal:** destroy the session and answer with JSON.
- **Files:** `authApiController.js`, `authApiRouter.js`
- **Do:** call `req.session.destroy(...)`, then `res.json({ message: "Logged out" })`.
- **Check:** after logout, `/api/auth/me` shows `isLoggedIn: false`.
- ⏸ **STOP**

#### 1.8 Auth API: `POST /api/auth/signup`

- **Goal:** create an account with JSON.
- **Files:** `authApiController.js`, `authApiRouter.js`
- **Do:** copy the existing `postSignup` and reuse `signupValidation`. Validation errors return `422 { errors }`; success returns `201 { message }`.
- **Check:** sending an empty body gives a 422 list of errors. Valid data creates the user.
- ⏸ **STOP**

#### 1.9 Homes API: `GET /api/homes`

- **Goal:** list all homes as JSON.
- **Files:** `controllers/api/homesApiController.js` (new), `routes/api/homesApiRouter.js` (new), `app.js` (mount at `/api/homes`).
- **Do:** `Home.find()`, then `res.json({ homes })`.
- **Check:** open `http://localhost:3001/api/homes` in the browser.
- ⏸ **STOP**

#### 1.10 Homes API: `GET /api/homes/:homeId`

- **Goal:** get one home.
- **Files:** `homesApiController.js`, `homesApiRouter.js`
- **Do:** an invalid id or a missing home gives `404 { message }`. Otherwise return `res.json({ home })`.
- **Check:** open one valid id and one fake id in the browser.
- ⏸ **STOP**

#### 1.11 Favourites API: `GET /api/favourites`

- **Goal:** list the logged-in user's favourite homes.
- **Files:** `controllers/api/favouritesApiController.js` (new), `routes/api/favouritesApiRouter.js` (new), `app.js` (mount at `/api/favourites` with `isAuth`).
- **Do:** same `populate("favorites")` logic as now, then `res.json({ homes })`.
- **Check:** logged out gives 401. Logged in gives your list.
- ⏸ **STOP**

#### 1.12 Favourites API: `POST /api/favourites`

- **Goal:** add a home to favourites.
- **Files:** `favouritesApiController.js`, `favouritesApiRouter.js`
- **Do:** read `homeId` from `req.body` and use the same `$addToSet` as now. Respond with `{ message }`.
- **Check:** POST `{ "homeId": "<id>" }`, then GET the list and see the home.
- ⏸ **STOP**

#### 1.13 Favourites API: `DELETE /api/favourites/:homeId`

- **Goal:** remove a home from favourites.
- **Files:** `favouritesApiController.js`, `favouritesApiRouter.js`
- **Do:** use the same `$pull` as the current `postRemoveFromFavorites`.
- **Check:** after the DELETE, the home is gone from the list.
- ⏸ **STOP**

#### 1.14 Host API: `GET /api/host/homes`

- **Goal:** the host's home list.
- **Files:** `controllers/api/hostApiController.js` (new), `routes/api/hostApiRouter.js` (new), `app.js` (mount at `/api/host` with `isAuth, isHost`).
- **Do:** `Home.find()`, then `res.json({ homes })`.
- **Check:** as a guest you get 403; as a host you get the list.
- ⏸ **STOP**

#### 1.15 Host API: `POST /api/host/homes`

- **Goal:** add a home with a photo.
- **Files:** `hostApiController.js`, `hostApiRouter.js`
- **Do:** copy `postAddHome`. Multer already runs globally in `app.js` and reads the `photoUrl` file field. No file gives `400 { message }`; success gives `201 { home }`.
- **Check:** use Thunder Client or Postman with a **form-data** body that includes an image, then check that the file appears in `uploads/`.
- ⏸ **STOP**

#### 1.16 Host API: `PUT /api/host/homes/:homeId`

- **Goal:** edit a home, and replace or remove its photo.
- **Files:** `hostApiController.js`, `hostApiRouter.js`
- **Do:** copy `postEditHome`, but take the id from `req.params.homeId` instead of the body. Respond with `{ home }`.
- **Check:** change the name, then GET it again and see the new name.
- ⏸ **STOP**

#### 1.16a Create route-specific `middleware/uploadPhoto.js`

- **Goal:** move Multer config into a reusable route-level middleware so uploads only run after auth/role checks.
- **Files:** `middleware/uploadPhoto.js` (new)
- **Do:** configure `diskStorage`, `fileFilter` (JPG/PNG), 5 MB limit, and `.single("photoUrl")` reusing `randomString` from `utils/uploadUtil.js`.
- **Check:** `node --check middleware/uploadPhoto.js` passes.
- ⏸ **STOP**

#### 1.16b Attach `uploadPhoto` to host upload routes

- **Goal:** wire `uploadPhoto` onto only the endpoints that accept a home photo.
- **Files:** `routes/api/hostApiRouter.js`, `routes/hostRouter.js`
- **Do:** add `uploadPhoto` middleware to `POST /homes` & `PUT /homes/:homeId` in `hostApiRouter.js`, and `POST /add-home` & `POST /edit-home` in `hostRouter.js`.
- **Check:** `node --check` passes on both routers.
- ⏸ **STOP**

#### 1.16c Remove global `multer` from `app.js` & update comments

- **Goal:** stop running Multer on every request in `app.js`.
- **Files:** `app.js`, `controllers/api/hostApiController.js`
- **Do:** remove `randomString`, `storage`, `fileFilter`, and `app.use(multer(...).single("photoUrl"))` from `app.js` (keep `require("multer")` for `MulterError` in the error handler) and update comments in `hostApiController.js`.
- **Check:** unauthenticated `POST /api/host/homes` with a file returns 401 **without** writing anything to `uploads/`, while logged-in host uploads still work.
- ⏸ **STOP**

#### 1.17 Host API: `DELETE /api/host/homes/:homeId`

- **Goal:** delete a home. The existing Mongoose hook already deletes the photo and cleans up favourites.
- **Files:** `hostApiController.js`, `hostApiRouter.js`
- **Do:** `Home.findOneAndDelete(...)`, then `res.json({ message })`.
- **Check:** the home disappears from `/api/homes`.
- ⏸ **STOP**

#### 1.18 JSON 404 for unknown `/api` routes

- **Goal:** `/api/whatever` returns JSON, not the EJS 404 page.
- **Files:** `app.js`
- **Do:** after the API routers and **before** `notFoundRouter`, add `app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }))`.
- **Check:** open `http://localhost:3001/api/nope`.
- ⏸ **STOP**

#### 1.19 JSON errors for `/api` in the error handler

- **Goal:** upload errors and crashes on `/api` routes return JSON.
- **Files:** `app.js` (the existing error handler)
- **Do:** at the top of the handler, if `req.path` starts with `/api`, send `res.status(...).json({ message })`. Use the same messages that already exist (file too large, only images allowed, server error).
- **Check:** uploading a file larger than 5 MB to `POST /api/host/homes` gives a JSON 400.
- ⏸ **STOP**

---

### Phase 2 — Scaffold the React app

#### 2.1 Create `client/` with Vite

- **Goal:** an empty React app inside the project.
- **Files:** `client/` (generated)
- **Do:** from the project root, run `npm create vite@latest client -- --template react`, then `cd client` and `npm install`.
- **Check:** `npm run dev` inside `client/` shows the Vite + React demo at `http://localhost:5173`.
- ⏸ **STOP**

#### 2.2 Remove the Vite demo content

- **Goal:** a clean starting point.
- **Files:** `client/src/App.jsx`, delete `App.css`, `index.css`, `assets/react.svg`; `client/src/main.jsx`; `client/index.html` (title becomes "StayNest Homes").
- **Do:** `App.jsx` just returns `<h1>StayNest Homes</h1>`.
- **Check:** the page shows only that heading.
- ⏸ **STOP**

#### 2.3 Add the Vite proxy to Express

- **Goal:** calls to `/api/...` and `/uploads/...` from React reach Express, and the cookie works.
- **Files:** `client/vite.config.js`
- **Do:** add `server.proxy` entries for `/api` and `/uploads` that point to `http://localhost:3001`.
- **Check:** with **both** servers running, `http://localhost:5173/api/homes` shows JSON.
- ⏸ **STOP**

#### 2.4 Add `global.css`

- **Goal:** the base look: reset, font, colour variables (rose accent, slate text), body background.
- **Files:** `client/src/styles/global.css` (new), `main.jsx` (import it).
- **Do:** roughly 40 lines of plain CSS with variables such as `--rose-600`, `--slate-800`, etc.
- **Check:** the background and font change.
- ⏸ **STOP**

#### 2.5 Add the `api.js` fetch helper

- **Goal:** one small file so pages don't repeat `fetch` boilerplate.
- **Files:** `client/src/api.js` (new)
- **Do:** five tiny functions: `apiGet`, `apiPost`, `apiPut`, `apiDelete`, `apiSendForm` (for FormData). Each one:
  - calls `fetch`;
  - parses the JSON;
  - **throws** an error object holding `status` and `data` when `!res.ok`.
- **Check:** temporarily call `apiGet("/api/homes")` in `App.jsx` and log the result to the console. Remove it afterwards.
- ⏸ **STOP**

> **Update:** `client/src/api.js` stays untouched as a reference for an optional cleanup in Step 14.7. All steps in Phases 4–11 below use raw `fetch()` directly (checking `res.ok` and calling `res.json()` at each call site).

---

### Phase 3 — Routing skeleton

#### 3.1 Install React Router and wrap the app

- **Files:** `client/package.json`, `main.jsx`
- **Do:** `npm install react-router-dom`, then wrap `<App />` in `<BrowserRouter>`.
- **Check:** the app still renders.
- ⏸ **STOP**

#### 3.2 Create empty placeholder pages

- **Files:** every file in `client/src/pages/` (see the folder structure).
- **Do:** each page only returns `<h1>Page Name</h1>`.
- **Check:** files exist; nothing renders them yet.
- ⏸ **STOP**

#### 3.3 Define all routes in `App.jsx`

- **Files:** `App.jsx`
- **Do:** `<Routes>` with:
  - `/` → `<Navigate to="/home" />`
  - `/home`
  - `/home/:homeId`
  - `/login`
  - `/signup`
  - `/favourites`
  - `/bookings`
  - `/reserve/:homeId`
  - `/host/host-home-list`
  - `/host/add-home`
  - `/host/edit-home/:homeId`
  - `/host/home-added`
  - `*`
- **Check:** typing each URL shows the matching placeholder heading.
- ⏸ **STOP**

#### 3.4 Add a `Layout` component with `<Outlet />`

- **Goal:** one shared wrapper (the navbar goes here later) around every page.
- **Files:** `components/Layout.jsx` (new), `App.jsx` (nest the routes under the layout route).
- **Check:** a temporary "Navbar here" text shows on every page.
- ⏸ **STOP**

---

### Phase 4 — Redux store + auth state

#### 4.1 Install Redux Toolkit + React Redux

- **Do:** `npm install @reduxjs/toolkit react-redux` inside `client/`.
- **Check:** packages appear in `client/package.json`.
- ⏸ **STOP**

#### 4.2 Create `authSlice` with plain state

- **Files:** `store/authSlice.js` (new)
- **Do:** `createSlice` with the state `{ user: null, isLoggedIn: false, checked: false }`. No reducers or thunks yet.
- **Check:** nothing visible yet.
- ⏸ **STOP**

#### 4.3 Create the store and wrap the app in `<Provider>`

- **Files:** `store/store.js` (new), `main.jsx`
- **Do:** `configureStore({ reducer: { auth: authReducer } })`, then wrap the app in `<Provider store={store}>`.
- **Check:** temporarily show `useSelector(s => s.auth.isLoggedIn)` on the page and see `false`.
- ⏸ **STOP**

#### 4.4 Add the `fetchMe` thunk

- **Files:** `authSlice.js`
- **Do:**
  - `createAsyncThunk("auth/fetchMe", async () => { const res = await fetch("/api/auth/me"); const data = await res.json(); if (!res.ok) throw new Error(data.message || "Failed to check auth"); return data; })`
  - in `extraReducers`, fill `user` and `isLoggedIn`, and set `checked = true` (on both success and failure).
- **Check:** nothing visible until 4.5.
- ⏸ **STOP**

#### 4.5 Call `fetchMe` when the app starts

- **Files:** `App.jsx`
- **Do:** `useEffect(() => { dispatch(fetchMe()) }, [])`. While `checked` is false, show "Loading...".
- **Check:** log in through the old EJS site (port 3001), then open the React app (port 5173). Redux DevTools (or the temporary text) shows you logged in.
- ⏸ **STOP**

#### 4.6 Add the `login` and `logout` thunks

- **Files:** `authSlice.js`
- **Do:**
  - `login` calls `fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(credentials) })`, parses `await res.json()`, calls `rejectWithValue(data)` when `!res.ok`, and stores `data.user` on success;
  - `logout` calls `fetch("/api/auth/logout", { method: "POST" })`, checks `res.ok`, and clears the user;
  - use `rejectWithValue` so pages can read server errors.
- **Check:** used in Phases 5 and 6.
- ⏸ **STOP**

---

### Phase 5 — Navbar

#### 5.1 Navbar markup + CSS Module

- **Files:** `components/Navbar.jsx` + `Navbar.module.css` (new), `Layout.jsx` (use it).
- **Do:** show the logo plus **all** links for now, styled like the current site (white bar, rose logo, sticky).
- **Check:** clicking the links changes the page without a full reload.
- ⏸ **STOP**

#### 5.2 Show links based on login status and role

- **Files:** `Navbar.jsx`
- **Do:** read `auth` from Redux and copy the rules from `views/partials/nav.ejs`:
  - **host:** Add Home, Host Homes List
  - **guest:** Bookings, Favourites
  - **logged out:** Login
- **Check:** the links change after logging in as a guest or a host.
- ⏸ **STOP**

#### 5.3 Highlight the active link with `NavLink`

- **Files:** `Navbar.jsx`, `Navbar.module.css`
- **Do:** use `NavLink`'s `className={({ isActive }) => ...}` for the rose background.
- **Check:** the current page's link is highlighted.
- ⏸ **STOP**

#### 5.4 Logout button

- **Files:** `Navbar.jsx`
- **Do:** `dispatch(logout())`, then `navigate("/login")`.
- **Check:** after logout the navbar shows only Home + Login.
- ⏸ **STOP**

---

### Phase 6 — Login & Signup pages

#### 6.1 Install React Hook Form + shared `Form.module.css`

- **Do:** `npm install react-hook-form`, and create `styles/Form.module.css` with these classes:
  - `.card`, `.title`, `.input`, `.inputError`
  - `.button`, `.errorBox`, `.fieldError`
  - `.row` (two columns)
- **Check:** the package is installed.
- ⏸ **STOP**

#### 6.2 Login form markup

- **Files:** `pages/LoginPage.jsx`
- **Do:** plain JSX copy of `views/auth/login.ejs`: email, password, button, and a "Sign Up" `<Link>`. No logic yet.
- **Check:** `/login` looks like the old page.
- ⏸ **STOP**

#### 6.3 Login: connect React Hook Form

- **Files:** `LoginPage.jsx`
- **Do:** `useForm()`, `register("email", { required: "Email is required" })`, the same for password, and show `errors.email?.message`.
- **Check:** submitting empty fields shows the messages without calling the server.
- ⏸ **STOP**

#### 6.4 Login: submit, server errors, redirect

- **Files:** `LoginPage.jsx`
- **Do:**
  - `onSubmit` dispatches `login(data)`;
  - on failure, show the server `errors` in the red box;
  - on success, `navigate("/home")`.
- **Check:** a wrong password shows "Invalid email or password". The correct one redirects and the navbar updates.
- ⏸ **STOP**

#### 6.5 Signup form markup

- **Files:** `pages/SignupPage.jsx`
- **Do:** a JSX copy of `views/auth/signup.ejs` with these fields:
  - first name and last name
  - email
  - password and confirm password
  - role radios (default: guest)
  - terms checkbox
- **Check:** `/signup` looks like the old page.
- ⏸ **STOP**

#### 6.6 Signup: React Hook Form + browser-side rules

- **Files:** `SignupPage.jsx`
- **Do:** simple rules only:
  - `required` and `minLength`;
  - the password must match confirm, using `validate: v => v === watch("password")`.

  The server still does the full validation.

- **Check:** wrong input shows messages under each field.
- ⏸ **STOP**

#### 6.7 Signup: submit, server errors per field, redirect

- **Files:** `SignupPage.jsx`
- **Do:**
  - call `fetch("/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(...) })` and `const data = await res.json()`;
  - when `res.status === 422` (or `!res.ok` with `data.errors`), loop over `data.errors` and call `setError(err.path, { message: err.msg })`;
  - when `res.ok`, `navigate("/login")`.
- **Gotcha:** send `terms: data.terms ? "yes" : ""` because the server's `notEmpty()` check treats `false` as filled in.
- **Check:** a duplicate email shows "An account with this email already exists" under the email field.
- ⏸ **STOP**

---

### Phase 7 — Route protection

#### 7.1 `ProtectedRoute`

- **Files:** `components/ProtectedRoute.jsx` (new)
- **Do:** if not logged in, `<Navigate to="/login" />`; otherwise `<Outlet />`.
- **Check:** used in 7.3.
- ⏸ **STOP**

#### 7.2 `HostRoute`

- **Files:** `components/HostRoute.jsx` (new)
- **Do:**
  - not logged in → `/login`;
  - logged in but not a host → show "403 – Host access is required" with a link home;
  - host → `<Outlet />`.
- **Check:** used in 7.3.
- ⏸ **STOP**

#### 7.3 Wrap the right routes

- **Files:** `App.jsx`
- **Do:**
  - **Logged in:** `/favourites`, `/bookings`, `/reserve/:homeId`
  - **Host:** all `/host/...` routes
- **Check:** logged out, `/favourites` sends you to `/login`. As a guest, `/host/add-home` shows the 403 message.
- ⏸ **STOP**

---

### Phase 8 — Home list & detail

#### 8.1 `HomeCard` component

- **Files:** `components/HomeCard.jsx` + `HomeCard.module.css` (new)
- **Do:**
  - props: `home`, plus an optional `children` area for buttons;
  - shows the image, location, name, description (2-line clamp), price per night and a **Details** `<Link>`.
- **Check:** used in 8.3.
- ⏸ **STOP**

#### 8.2 Home list page: load homes

- **Files:** `pages/HomeListPage.jsx`
- **Do:** `useState([])` + `useEffect` → `fetch("/api/homes")` + `await res.json()` (checking `if (!res.ok)`). Show "Loading..." and an error message when needed.
- **Check:** temporarily print `homes.length` on the page.
- ⏸ **STOP**

#### 8.3 Home list page: grid, count badge, empty state

- **Files:** `HomeListPage.jsx` + `HomeListPage.module.css`
- **Do:**
  - a responsive CSS grid (1, 2 or 3 columns);
  - a "Registered Homes" heading with an "N Homes" badge;
  - the empty-state box when there are no homes.
- **Check:** looks like the old `/home` page.
- ⏸ **STOP**

#### 8.4 Fallback image

- **Files:** `HomeCard.jsx`
- **Do:** `onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_URL }}` (the same Unsplash URL as now).
- **Check:** a home with a broken or empty `photoUrl` shows the fallback.
- ⏸ **STOP**

#### 8.5 Home detail page: load one home

- **Files:** `pages/HomeDetailPage.jsx`
- **Do:** `useParams()` → `fetch("/api/homes/" + homeId)` + `res.json()`. If `res.status === 404`, `navigate("/home")`.
- **Check:** clicking **Details** on a card shows the right home's name.
- ⏸ **STOP**

#### 8.6 Home detail page: layout + styles

- **Files:** `HomeDetailPage.jsx` + `HomeDetailPage.module.css`
- **Do:** copy the old layout:
  - image on the left, with a Back button and a price badge on top of it;
  - info on the right;
  - a **Reserve Now** link at the bottom.
- **Check:** looks like the old detail page and works on mobile width.
- ⏸ **STOP**

---

### Phase 9 — Favourites

#### 9.1 `favouritesSlice` with `fetchFavourites`

- **Files:** `store/favouritesSlice.js` (new), `store.js` (add the reducer).
- **Do:** state `{ items: [], status: "idle" }`. The `fetchFavourites` thunk calls `fetch("/api/favourites")`, checks `res.ok`, and returns `await res.json()`.
- **Check:** nothing visible yet.
- ⏸ **STOP**

#### 9.2 `addFavourite` and `removeFavourite` thunks

- **Files:** `favouritesSlice.js`
- **Do:**
  - `addFavourite(homeId)` calls `fetch("/api/favourites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ homeId }) })` (checking `res.ok`) and then dispatches `fetchFavourites` again (simple, no clever merging);
  - `removeFavourite(homeId)` calls `fetch("/api/favourites/" + homeId, { method: "DELETE" })` (checking `res.ok`) and then filters the item out of `items`.
- **Check:** used next.
- ⏸ **STOP**

#### 9.3 `FavouriteButton` component

- **Files:** `components/FavouriteButton.jsx` + `.module.css` (new)
- **Do:**
  - renders **only** when the user is logged in **and** a guest (same rule as `favoritesButton.ejs`);
  - a heart icon plus "Favorite";
  - clicking it dispatches `addFavourite(home._id)`.
- **Check:** used next.
- ⏸ **STOP**

#### 9.4 Use `FavouriteButton` in `HomeCard` and the detail page

- **Files:** `HomeListPage.jsx`, `HomeDetailPage.jsx`
- **Do:** pass `<FavouriteButton home={home} />` as a child of `HomeCard` and add it to the detail page's action bar.
- **Check:** as a guest, click it, then `/api/favourites` contains the home.
- ⏸ **STOP**

#### 9.5 Favourites page

- **Files:** `pages/FavouritesPage.jsx`
- **Do:**
  - on mount, `dispatch(fetchFavourites())`;
  - render a `HomeCard` for each item, with a red **Remove** button that dispatches `removeFavourite`;
  - add the "Here are your Favourites" heading, a count badge and the empty state.
- **Check:** removing a home makes the card disappear right away.
- ⏸ **STOP**

---

### Phase 10 — Bookings & Reserve

#### 10.1 Bookings page

- **Files:** `pages/BookingsPage.jsx`
- **Do:** static heading and text, the same as `bookings.ejs`.
- **Check:** `/bookings` shows "Your Bookings".
- ⏸ **STOP**

#### 10.2 Reserve page

- **Files:** `pages/ReservePage.jsx` + `ReservePage.module.css`
- **Do:**
  - load the home by id with raw `fetch("/api/homes/" + homeId)`;
  - show "Reserve {name}", the location and price, a small image card, and **View Bookings** / **Browse More** links;
  - add a "← Back to Home" link at the top.
- **Check:** **Reserve Now** on the detail page opens this page with the right home.
- ⏸ **STOP**

---

### Phase 11 — Host pages

#### 11.1 Host home list page

- **Files:** `pages/HostHomeListPage.jsx`
- **Do:** `fetch("/api/host/homes")` (`await res.json()`, checking `res.ok`), then render a `HomeCard` for each home with an **Edit** `<Link to={"/host/edit-home/" + id}>`.
- **Check:** as a host, the list shows.
- ⏸ **STOP**

#### 11.2 Host home list: Delete button

- **Files:** `HostHomeListPage.jsx`
- **Do:** `window.confirm("Delete this home?")`, then `fetch("/api/host/homes/" + id, { method: "DELETE" })` (checking `res.ok`), then remove the home from the local `useState` list.
- **Check:** the card disappears, and so does the photo in `uploads/`.
- ⏸ **STOP**

#### 11.3 Home form page: markup for Add mode

- **Files:** `pages/HomeFormPage.jsx` + `HomeFormPage.module.css`
- **Do:** a JSX copy of `edit-home.ejs`: name, price, location, a file input (`accept="image/png, image/jpeg"`), description, and a submit button. Title: "Register Your Home".
- **Check:** `/host/add-home` looks like the old page.
- ⏸ **STOP**

#### 11.4 Home form: React Hook Form + submit FormData (Add)

- **Files:** `HomeFormPage.jsx`
- **Do:**
  - `useForm()`, with `required` on name, price and location;
  - on submit, build `new FormData()` and append each field plus `data.photoUrl[0]`;
  - call `fetch("/api/host/homes", { method: "POST", body: formData })` (do not set `Content-Type` manually so the browser adds the multipart boundary), parse `await res.json()`, and check `res.ok`;
  - then `navigate("/host/home-added", { state: { home } })`.
- **Check:** the new home appears in `/api/homes`, and the image loads.
- ⏸ **STOP**

#### 11.5 Home added page

- **Files:** `pages/HomeAddedPage.jsx`
- **Do:** read the home from `useLocation().state`. Show 🎉, "Home Registered Successfully!", the name and description, and an **Add Another Home** link. If there is no state, redirect to `/host/host-home-list`.
- **Check:** this page appears after adding a home.
- ⏸ **STOP**

#### 11.6 Home form: Edit mode

- **Files:** `HomeFormPage.jsx`
- **Do:**
  - if `useParams().homeId` exists, you are in edit mode;
  - load the home with `fetch("/api/homes/" + homeId)` and call `reset({ name, price, location, description })` to fill the form;
  - change the title to "Edit Your Home" and the button to "Update Home".
- **Check:** **Edit** on the host list opens a filled-in form.
- ⏸ **STOP**

#### 11.7 Home form: photo preview + Replace / Delete toggle

- **Files:** `HomeFormPage.jsx`, `HomeFormPage.module.css`
- **Do:** replace the old inline `<script>` with React state:
  - `previewUrl`;
  - `removePhoto` (true or false);
  - **Replace** opens the file picker, using a `ref`;
  - choosing a file updates the preview with `URL.createObjectURL` and sets `removePhoto` back to false;
  - **Delete** toggles `removePhoto`, dims the preview and shows "Undo".
- **Check:** the buttons behave like the old page.
- ⏸ **STOP**

#### 11.8 Home form: submit edits with `PUT`

- **Files:** `HomeFormPage.jsx`
- **Do:** in edit mode, append `removePhoto: "on"` when it is marked, then call `fetch("/api/host/homes/" + homeId, { method: "PUT", body: formData })` (checking `res.ok`) and `navigate("/host/host-home-list")`.
- **Check:** edit a name, replace a photo, and remove a photo. All three work.
- ⏸ **STOP**

---

### Phase 12 — 404 page

#### 12.1 `NotFoundPage`

- **Files:** `pages/NotFoundPage.jsx`
- **Do:** copy `error404.ejs` in JSX, with a "Go Home" `<Link>`.
- **Check:** `/anything-random` shows it.
- ⏸ **STOP**

---

### Phase 13 — Serve React from Express

#### 13.1 Build the React app

- **Do:** run `npm run build` inside `client/`.
- **Check:** `client/dist/index.html` exists.
- ⏸ **STOP**

#### 13.2 Express serves `client/dist`

- **Files:** `app.js`
- **Do:** `app.use(express.static(path.join(rootPath, "client", "dist")))`.
- **Check:** `http://localhost:3001/` loads the React app (old EJS routes may still answer some URLs until Phase 14).
- ⏸ **STOP**

#### 13.3 Send unknown page URLs to React

- **Goal:** refreshing on `/home/123` must load React, not a server 404.
- **Files:** `app.js`
- **Do:** after the API routes and the `/api` 404, add a final middleware: for `GET` requests, `res.sendFile(client/dist/index.html)`.
- **Check:** refreshing on any React page works.
- ⏸ **STOP**

#### 13.4 Update root `package.json` scripts and `nodemon.json`

- **Files:** `package.json`, `nodemon.json`
- **Do:**
  - `"build": "npm install --prefix client && npm run build --prefix client"`
  - `"client": "npm run dev --prefix client"`
  - keep `"dev"` (nodemon) and `"start"`
  - in `nodemon.json`, add `client/` to `ignore` and drop `ejs` from `ext`
- **Check:** `npm run build` works from the root.
- ⏸ **STOP**

> **Daily development after this step:** Terminal 1: `npm run dev` (Express). Terminal 2: `npm run client` (React). Open `http://localhost:5173`.

---

### Phase 14 — Remove old EJS / Tailwind (`views/` stays)

#### 14.1 Unmount the old routers and old middleware

- **Files:** `app.js`
- **Do:**
  - remove `app.use(storeRouter)`, `app.use("/host", requireHost, hostRouter)`, `app.use(authRouter)` and `app.use(notFoundRouter)`;
  - remove the old redirect guard, the `publicPaths` list, the `requireHost` function and the `res.locals` middleware;
  - remove the HTML branch of the error handler (keep JSON only).
- **Check:** the React app still works fully at `http://localhost:3001`.
- ⏸ **STOP**

#### 14.2 Remove the old EJS controllers and routers

- **Files:** `controllers/authController.js`, `hostController.js`, `storeController.js`, `notFoundController.js`, and `routes/authRouter.js`, `hostRouter.js`, `storeRouter.js`, `notFoundRouter.js`.
- **Do:** **I will ask you first:** delete them, or move them to a `backup/` folder?
- **Check:** the server starts without errors.
- ⏸ **STOP**

#### 14.3 Remove the view engine settings

- **Files:** `app.js`
- **Do:** delete `app.set("view engine", "ejs")` and `app.set("views", "views")`.
- **Check:** the server starts. **`views/` folder still exists.**
- ⏸ **STOP**

#### 14.4 Uninstall the EJS and Tailwind packages

- **Do:** `npm uninstall ejs tailwindcss autoprefixer postcss`
- **Check:** they are gone from `package.json`, and the server still starts.
- ⏸ **STOP**

#### 14.5 Delete the Tailwind config, scripts and output

- **Files:** delete `tailwind.config.js` and `public/output.css` (and `public/home.css` if it is unused); remove the `"tailwindcss"` script from `package.json`.
- **Do:** leave `views/input.css` alone, because it is part of the `views/` backup.
- **Check:** `npm run build` and `npm start` both work.
- ⏸ **STOP**

#### 14.6 Final full manual test

Run `npm run build` and then `npm start`, open `http://localhost:3001`, and test:

- [ ] Sign up as a guest; sign up as a host
- [ ] Log in / log out (the navbar changes correctly)
- [ ] Home list → Details → Reserve → Bookings
- [ ] Guest: add a favourite, see it on Favourites, remove it
- [ ] Host: add a home with a photo → "Home added" page
- [ ] Host: edit the name, replace the photo, delete the photo
- [ ] Host: delete a home (its photo is removed from `uploads/`)
- [ ] Guest visiting `/host/add-home` sees the 403 message
- [ ] Logged out visiting `/favourites` is sent to `/login`
- [ ] Refreshing on `/home/<id>` still works
- [ ] A random URL shows the 404 page
- [ ] `views/` folder is still present ✅

#### 14.7 (Optional) Refactor raw `fetch` calls to `client/src/api.js`

- **Files:** `client/src/api.js` (already created in 2.5), plus the slices and pages that call `fetch()`.
- **Do:** only if you decide at the end that you want to DRY up the repeated `headers` / `res.json()` / `if (!res.ok)` blocks, replace raw `fetch()` calls with `apiGet`, `apiPost`, `apiDelete`, and `apiSendForm` from `client/src/api.js` (or delete `client/src/api.js` if you prefer keeping raw `fetch`).

🎉 **Migration complete.**
