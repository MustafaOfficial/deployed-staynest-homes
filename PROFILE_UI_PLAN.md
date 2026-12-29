# Profile Page UI Upgrade Plan

## Goal
Upgrade `/profile` into a clean, modern multi-card dashboard using only `client/src/pages/ProfilePage.jsx` and `client/src/pages/ProfilePage.module.css` (plus existing shared SVG icons from `client/src/components/Icons.jsx`), with no backend changes or new dependencies.

## Design Choices Confirmed
- **Layout:** Multi-card dashboard (hero banner card + separate clean cards for Activity Summary, Account Details, Security, Become a Host promo, and Actions).
- **Upgrades:**
  - Soft rose gradient hero header with elevated initials avatar & status badge
  - Clickable Activity Summary tiles with icons (`/favourites`, `/bookings`, `/host/host-home-list`)
  - Icons beside Account Details rows (User, Mail, Phone, Role) & section headers
  - Side-by-side First/Last Name grid in the Edit Profile form
  - Cleaner Become a Host promo banner card for guest accounts
- **Scope:** `ProfilePage.jsx` and `ProfilePage.module.css` only.

## Steps

- [✅] **Step 1: Multi-card layout & soft rose hero header**
  Replace the single outer `.card` in `ProfilePage.jsx` / `ProfilePage.module.css` with a stacked multi-card container (`gap: 1.25rem`). Turn the top profile header into a dedicated hero card with a soft rose gradient banner strip, elevated circular initials avatar with a white ring and subtle shadow, cleaner name/email typography, and refined role/mode pills.

- [✅] **Step 2: Clickable Activity Summary card with icons**
  Wrap Activity Summary in its own card with tinted icon badges using `HeartIcon`, `CalendarIcon`, and `HomeIcon` from `Icons.jsx`. Add hover border/lift transitions and wrap tiles in `<Link>` where safe (`/favourites` and `/bookings` for guests or hosts in Traveller mode; `/host/host-home-list` for hosts). Keep tiles non-clickable when a host is in Host mode for traveller-only routes so clicking never triggers an unexpected redirect.

- [✅] **Step 3: Account Details card with icons & 2-column Edit Profile grid**
  Wrap Account Details in its own card with an icon in the section header and `EditIcon` inside the **Edit Profile** button. Add `UserIcon`, `MailIcon`, `PhoneIcon`, and role badge icons beside the read-only detail rows. In the Edit Profile form, place First Name and Last Name side-by-side on wider screens (`min-width: 480px`) and stack cleanly on narrow phones.

- [✅] **Step 4: Security card, Become a Host promo banner & Actions card**
  Wrap Security in its own card with a clean header style matching Account Details. For guest accounts, replace the plain **Become a Host** button with a soft rose-tinted promo banner card (headline, short value proposition, and action button). Place **Logout** in a clean bottom card/footer area aligned consistently with the rest of the page, and lightly polish the Become a Host confirmation modal styling.

- [✅] **Step 5: Build & visual verification**
  Run `npm --prefix client run build` so port `3001` serves the updated bundle, then verify `/profile` in the browser (hero header, clickable stats, Account Details icons & Edit Profile grid, Security form, Become a Host promo card & modal, and Logout).
