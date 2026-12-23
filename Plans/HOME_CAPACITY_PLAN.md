# Home Guest Capacity Plan

Replace the raw MongoDB ID (`House No : {homeId}`) badge on `HomeDetailPage` with a guest capacity badge, collect `capacity` as a required input when hosts create or edit a home, show capacity on `HomeCard`, and provide a one-time backfill script for existing homes in MongoDB.

## How we will work

- **One step per response.** Complete one step, explain what changed and why, mark it `- [✅]`, and stop for review (reply `n` or `next` to continue).
- **Keep it simple.** Reuse the same positive-integer validation style as `price`, React Hook Form, and plain CSS Modules, with detailed comments on all new or changed code.

## Agreed decisions

| Topic | Choice |
| --- | --- |
| Capacity validation | Required, **any positive whole number** (`>= 1`, no max — same style as `price`) |
| Backfill script style | Hardcoded default capacity of `2` with a `--dry-run` flag to preview without writing (`scripts/backfillHomeCapacity.js`) |
| UI display | Replace the `"House No"` badge on `HomeDetailPage` with a capacity badge **and** show capacity on `HomeCard` across listing pages |

---

## Implementation Steps

- [✅] **1. Add required `capacity` field to the Home model (`Models/home.js`).**
  - **Goal:** Store each home's guest capacity in MongoDB as a required positive whole number (`>= 1`), matching the validation pattern used for `price`.
  - **Files:** `Models/home.js`
  - **Do:** Add a `capacity` field to `homeSchema` with `type: Number`, `required: [true, "Capacity is required"]`, `min: [1, "Capacity must be at least 1"]`, and `validate: { validator: Number.isInteger, message: "Capacity must be a whole number" }`, with detailed comments.
  - **Check:** Run `node --check Models/home.js`.

- [✅] **2. Create one-time backfill script for existing homes (`scripts/backfillHomeCapacity.js`).**
  - **Goal:** Assign a default `capacity` of `2` to legacy `Home` documents created before `capacity` became required, without overwriting any home that already has a capacity.
  - **Files:** `scripts/backfillHomeCapacity.js`
  - **Do:** Follow the same `--dry-run` pattern as `scripts/migrateHomePrices.js`:
    - Hardcode `DEFAULT_CAPACITY = 2`.
    - Query only homes where `capacity` is missing (`$exists: false`) or `null` so the script is safe to re-run.
    - When `--dry-run` is passed, list the matching homes and print what would change without writing to MongoDB.
    - Otherwise update matching homes with `$set: { capacity: DEFAULT_CAPACITY }` and print a clear summary.
  - **Check:** Run `node --check scripts/backfillHomeCapacity.js`.

- [✅] **3. Validate and save `capacity` in the Host API controller (`controllers/api/hostApiController.js`).**
  - **Goal:** Enforce positive whole-number validation for `capacity` on `POST /api/host/homes` and `PUT /api/host/homes/:homeId`, clean up uploaded photos on validation failure, and save `capacity` on the home document.
  - **Files:** `controllers/api/hostApiController.js`
  - **Do:**
    - Generalize `parsePositiveIntegerPrice` to `parsePositiveInteger(rawValue)` and use it for both `price` and `capacity`.
    - In `createHome` and `updateHome`, extract `capacity` from `req.body`, validate it (returning `422` and deleting any newly uploaded photo if invalid), and save `capacity` on the `Home` document.
  - **Check:** Run `node --check controllers/api/hostApiController.js`.

- [✅] **4. Add required Guest Capacity input to the Home Add/Edit form (`client/src/pages/HomeFormPage.jsx`).**
  - **Goal:** Let hosts enter and edit guest capacity with client-side validation and submit it in multipart `FormData`.
  - **Files:** `client/src/pages/HomeFormPage.jsx`
  - **Do:**
    - Include `capacity` in `reset(...)` for Add mode (`""`) and Edit mode (`data.home.capacity ?? ""`).
    - Append `capacity` to `FormData` inside `customOnSubmit`.
    - Add a `Guest Capacity` `<input type="number" min="1" step="1" />` field with React Hook Form rules (`required`, `valueAsNumber: true`, positive integer `>= 1`).
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.

- [✅] **5. Replace `"House No"` badge with Capacity badge on `HomeDetailPage` (`client/src/pages/HomeDetailPage.jsx`, `client/src/pages/HomeDetailPage.module.css`).**
  - **Goal:** Replace the raw MongoDB ID (`House No : {homeId}`) badge in the top meta row with a user-friendly guest capacity badge.
  - **Files:** `client/src/pages/HomeDetailPage.jsx`, `client/src/pages/HomeDetailPage.module.css`
  - **Do:**
    - Replace `<span className={styles.houseIdBadge}>House No : {homeId}</span>` with a capacity badge (e.g., `Capacity: 4 guests` / `1 guest` with a small users icon) shown when `home.capacity` is present.
    - Replace `.houseIdBadge` with `.capacityBadge` (and icon styling) in `HomeDetailPage.module.css`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.

- [✅] **6. Display guest capacity on `HomeCard` (`client/src/components/HomeCard.jsx`, `client/src/components/HomeCard.module.css`).**
  - **Goal:** Show guest capacity on property cards across listing pages (Home List, Favourites, Host Home List).
  - **Files:** `client/src/components/HomeCard.jsx`, `client/src/components/HomeCard.module.css`
  - **Do:**
    - Render a subtle capacity line with a small users icon (e.g., `Capacity: 4 guests` / `1 guest`) when `home.capacity` is present.
    - Add matching clean styles in `HomeCard.module.css`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.

- [✅] **7. Run the backfill script on MongoDB & update `codex_improvement.md`.**
  - **Goal:** Backfill existing MongoDB homes with `capacity: 2` and record the completed fix in `codex_improvement.md`.
  - **Files:** `codex_improvement.md`
  - **Do:**
    - Run `node scripts/backfillHomeCapacity.js --dry-run` to inspect affected homes, then run `node scripts/backfillHomeCapacity.js` to apply `capacity: 2`.
    - Update the `HomeDetailPage` `"House No"` item in `codex_improvement.md`.
  - **Check:** Re-run `node scripts/backfillHomeCapacity.js --dry-run` and verify `0` homes remain missing `capacity`.
