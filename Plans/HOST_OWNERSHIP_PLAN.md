# Host Ownership Plan (Loading & Manipulating Homes)

Ensure each home belongs to the host who created it so every host's **Host Homes** dashboard (`/host/host-home-list`) only lists their own properties, and only the owning host can view the edit form, update, or delete their home — while the public `/home` page still displays all homes to everyone (including logged-in hosts).

## How we will work

- **One step per response.** Complete one step, explain what changed and why, mark it `- [✅]`, and stop for review (reply `n` or `next` to continue).
- **Keep it simple.** Use straightforward Express middleware, Mongoose queries, and local React state (`useState` + `useEffect`), with detailed comments on all new or changed code.

## Agreed decisions

| Topic | Choice |
| --- | --- |
| Public `/home` page | Keeps showing **all** homes from all hosts (even when logged in as a host), with no Edit/Delete options |
| Host dashboard (`/host/host-home-list`) | Shows **only** the logged-in host's own homes (`GET /api/host/homes`), with Edit and Delete buttons |
| Ownership check placement | Shared `middleware/isHomeOwner.js` running **before** `uploadPhoto` on `/api/host/homes/:homeId` (attaches `req.home`, returns `404` or `403` before Multer writes files to disk) |
| Manual Edit URL (`/host/edit-home/:homeId`) | Fetches owner-checked `GET /api/host/homes/:homeId`; on `403`, blocks the form and displays `"You cannot edit another host's home."` with a link back to `/host/host-home-list` |
| Existing homes in MongoDB | Include a small one-time script (`scripts/backfillHomeOwners.js`) to assign old ownerless homes to one of your host accounts |

---

## Implementation Steps

- [✅] **1. Add `host` owner reference to `Models/home.js`.**
  - **Goal:** Link every home document in MongoDB to the host `User` who created it.
  - **Files:** `Models/home.js`
  - **Do:** Add `host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }` to `homeSchema` with clear comments explaining the relationship.
  - **Check:** Run `node --check Models/home.js`.

- [✅] **2. Add a one-time backfill script for existing homes (`scripts/backfillHomeOwners.js`).**
  - **Goal:** Assign existing ownerless homes in MongoDB to one of your host accounts so they still appear in that host's dashboard and can be edited or deleted.
  - **Files:** `scripts/backfillHomeOwners.js` (new)
  - **Do:** Connect to MongoDB using `MONGO_URL` from `.env`, find the target host (by optional CLI email `node scripts/backfillHomeOwners.js <email>`, or automatically if only one host exists, otherwise listing available host emails), update all homes missing `host` (`$exists: false` or `null`), log the updated count, and disconnect cleanly.
  - **Check:** Run `node --check scripts/backfillHomeOwners.js` (and optionally run the script against MongoDB when ready).

- [✅] **3. Create `middleware/isHomeOwner.js` to load and verify ownership.**
  - **Goal:** Centralize `homeId` validation, lookup, and host ownership verification before Multer or controller logic runs.
  - **Files:** `middleware/isHomeOwner.js` (new)
  - **Do:** Validate `req.params.homeId` (`404` if invalid), load `Home.findById(homeId)` (`404` if missing), verify `home.host` matches `req.session.user._id` (`403` with `"You cannot edit another host's home."` if owned by someone else or unowned), attach `req.home = home`, and call `next()`.
  - **Check:** Run `node --check middleware/isHomeOwner.js`.

- [✅] **4. Scope `hostApiController.js` and `hostApiRouter.js` to the logged-in host.**
  - **Goal:** Ensure hosts only load, create, edit, and delete their own homes through `/api/host/*`.
  - **Files:** `controllers/api/hostApiController.js`, `routes/api/hostApiRouter.js`
  - **Do:**
    - Filter `getHostHomes` with `Home.find({ host: req.session.user._id })` (leaving public `GET /api/homes` untouched).
    - Add `getHostHomeById` returning `{ home: req.home }` for Edit mode.
    - Save `host: req.session.user._id` in `createHome`.
    - Simplify `updateHome` to update and save `req.home` directly.
    - Scope `deleteHome` with `Home.findOneAndDelete({ _id: req.home._id, host: req.session.user._id })` so the photo/favourites cleanup hook still fires.
    - Wire `isHomeOwner` on `GET /homes/:homeId`, **before** `uploadPhoto` on `PUT /homes/:homeId`, and on `DELETE /homes/:homeId` in `hostApiRouter.js`.
  - **Check:** Run `node --check controllers/api/hostApiController.js` and `node --check routes/api/hostApiRouter.js`.

- [✅] **5. Block unauthorized Edit URLs in `HomeFormPage.jsx`.**
  - **Goal:** Prevent a host from viewing or editing another host's home if they manually visit `/host/edit-home/:homeId`.
  - **Files:** `client/src/pages/HomeFormPage.jsx`, `client/src/pages/HomeFormPage.module.css`
  - **Do:** Fetch `/api/host/homes/${homeId}` in Edit mode. On `403`, hide the form and render a clear message (`"You cannot edit another host's home."`) inside the card with a styled link back to `/host/host-home-list`. Keep `404` redirecting to `/host/host-home-list`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.

- [✅] **6. Run backfill & verify host ownership end-to-end.**
  - **Goal:** Confirm isolation between multiple hosts while keeping public browsing intact.
  - **Files:** `HOST_OWNERSHIP_PLAN.md`
  - **Do:** Run `scripts/backfillHomeOwners.js` for existing homes if needed; verify public `/home` shows all homes, `/host/host-home-list` shows only each host's own homes, Add/Edit/Delete work for owned homes, manual `/host/edit-home/<otherHostHomeId>` shows the blocked message, unauthorized `PUT`/`DELETE` return `403` without orphaned uploads, and frontend lint/build checks pass.
  - **Check:** `npm run lint --prefix client` and `npm run build --prefix client` pass cleanly.
