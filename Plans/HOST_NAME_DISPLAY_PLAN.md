# Host Name Display Plan (Card & Detail Page)

Show the home's host (owner) full name (`"Hosted by First Last"` with a small user icon) on every `HomeCard` across the app (Home list, Favourites, and Host Homes) and as an info chip next to the price chip on `HomeDetailPage`.

## How we will work

- **One step per response.** Complete one step, explain what changed and why, mark it `- [✅]`, and stop for review (reply `n` or `next` to continue).
- **Keep it simple.** Populate only `firstName` and `lastName` from `User` (never sensitive fields like `email` or `password`), use straightforward React JSX + CSS Modules, and add detailed comments to all new or changed code.

## Agreed decisions

| Topic | Choice |
| --- | --- |
| Card coverage | Show on **all** `HomeCard` instances (Home list, Favourites, and Host Homes) |
| Label format | `"Hosted by First Last"` with a small user icon |
| Detail page placement | Info chip inside `chipsRow` next to the price chip |
| Missing/unpopulated host | Safely omit the host label/chip if `home.host` is not populated |

---

## Implementation Steps

- [✅] **1. Populate `host` name in public homes API (`controllers/api/homesApiController.js`).**
  - **Goal:** Return the host's `firstName` and `lastName` on `GET /api/homes` and `GET /api/homes/:homeId`.
  - **Files:** `controllers/api/homesApiController.js`
  - **Do:** Chain `.populate("host", "firstName lastName")` on `Home.find()` in `getHomes` and `Home.findById(homeId)` in `getHomeById`, with comments explaining why only `firstName` and `lastName` are selected.
  - **Check:** Run `node --check controllers/api/homesApiController.js`.

- [✅] **2. Populate `host` name in favourites & host homes APIs (`controllers/api/favouritesApiController.js`, `controllers/api/hostApiController.js`).**
  - **Goal:** Ensure `HomeCard` also receives `home.host` on `/favourites` and `/host/host-home-list`.
  - **Files:** `controllers/api/favouritesApiController.js`, `controllers/api/hostApiController.js`
  - **Do:**
    - Update `getFavourites` to use nested populate: `.populate({ path: "favorites", populate: { path: "host", select: "firstName lastName" } })`.
    - Update `getHostHomes` to chain `.populate("host", "firstName lastName")`.
  - **Check:** Run `node --check controllers/api/favouritesApiController.js` and `node --check controllers/api/hostApiController.js`.

- [✅] **3. Show `"Hosted by First Last"` on `HomeCard` (`client/src/components/HomeCard.jsx`, `client/src/components/HomeCard.module.css`).**
  - **Goal:** Display the host's full name with a small user icon on every home card.
  - **Files:** `client/src/components/HomeCard.jsx`, `client/src/components/HomeCard.module.css`
  - **Do:** Safely format `home.host` (`firstName` + `lastName`) and, when present, render a clean `"Hosted by First Last"` row with a small user icon inside the card body; add matching styles in `HomeCard.module.css`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.

- [✅] **4. Show `"Hosted by First Last"` chip on `HomeDetailPage` (`client/src/pages/HomeDetailPage.jsx`, `client/src/pages/HomeDetailPage.module.css`).**
  - **Goal:** Display the host's full name as an info chip right beside the price chip on the home detail page.
  - **Files:** `client/src/pages/HomeDetailPage.jsx`, `client/src/pages/HomeDetailPage.module.css`
  - **Do:** Safely format `home.host` (`firstName` + `lastName`) and, when present, render a second `.chip` inside `chipsRow` with a user icon and `"Hosted by First Last"`; add any needed label/name text styles in `HomeDetailPage.module.css`.
  - **Check:** Run `npm run lint --prefix client` and `npm run build --prefix client`.
