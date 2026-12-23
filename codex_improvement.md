# StayNest Homes — MERN internship project review

**Updated on December 20, 2026** · Branch `react-refactoring` · Commit `150239f` plus local changes

StayNest already has a solid foundation for a MERN internship portfolio. The biggest opportunity is to turn the existing property listings into a complete booking platform.tty

This review covers the React frontend, Express backend, MongoDB models, authentication, Redux store, user interface, and public GitHub repository. I also checked the interface at desktop and mobile widths using sample data.

## 1. Current project assessment

These ratings reflect my judgment of the code and interface at the time of review. They are subjective estimates of portfolio readiness.

| Area | Rating | Assessment |
|---|---|---|
| Backend architecture | 8/10 | Good separation of controllers, routes, models, and middleware |
| Authentication | 8/10 | bcrypt, sessions, MongoDB session storage, and role checks |
| React | 7/10 | Reusable components, routing, and React Hook Form |
| Redux Toolkit | 8/10 | Auth and favourites state synced across navigation, toggle, and refresh |
| Database design | 7/10 | User–Home ownership and validated integer prices in place; missing booking relationships |
| UI/UX | 6/10 | Clean desktop design, limited booking functionality, and mobile navigation issues |
| Security | 8/10 | Object-level host ownership authorization, Helmet (CSP/HSTS), and session regeneration |
| Testing | 1/10 | No automated test suite |
| GitHub presentation | 3/10 | Missing project README and an older version on the default branch |

**Overall portfolio readiness is 7/10.** Completing the core booking experience and demonstrating that it works would make this a much stronger internship project.

## 2. What you have already done well

Several existing features are worth discussing in an interview.

- Session-based authentication with MongoDB persistence.
- Password hashing using bcrypt.
- Guest and host roles.
- Protected frontend routes and backend middleware.
- REST API architecture.
- Image uploads using Multer.
- React Hook Form with validation.
- [✅] Redux Toolkit for authentication and synced favourites state.
- MongoDB references and automatic favourites cleanup when a home is deleted.
- Migration from EJS to React.
- [✅] Host property ownership and object-level authorization (`isHomeOwner` middleware + owner backfill script).
- [✅] Helmet security headers (CSP and production HSTS) implemented.
- [✅] Validated positive-integer nightly prices across Mongoose schema, Express API, and React form (plus legacy MongoDB string prices migrated via `migrateHomePrices.js`).
- [✅] Required positive-integer guest `capacity` across Mongoose schema, Express API, and React Add/Edit form, displayed as a badge on `HomeDetailPage` and on `HomeCard` (with legacy homes backfilled to `2` via `scripts/backfillHomeCapacity.js`).

The **EJS-to-React migration** is particularly worth highlighting. You can explain how you converted a server-rendered application into a React single-page application backed by Express APIs, how you restored sessions after a refresh, and how you handled protected routes.

## 3. Critical issues to fix first

### A. The booking system is incomplete

I walked through the current reservation flow.

**Home → Details → Reserve Now → View Bookings → Empty page**

[ReservePage.jsx](client/src/pages/ReservePage.jsx#L114) offers navigation links after the property summary. [BookingsPage.jsx](client/src/pages/BookingsPage.jsx#L6) displays a static heading and subtitle. The project has no booking model or booking API.

**A working reservation flow should be your biggest feature investment.**

### B. Additional issues

| Issue | Recommended improvement |
|---|---|
| [Mobile navigation overflows](client/src/components/Navbar.module.css#L14) | Add a responsive menu. At 390px, Logout was off-screen for guests and clipped for hosts. |
| [Auth validation temporarily relaxed for local testing](validators/authValidator.js#L22) | Matching `.toLowerCase()` is now prepared in both signup and login (plus `Models/user.js`). Uncomment `.toLowerCase()`, `.isEmail()`, password strength, and `confirmPassword` rules before deploying. |
| [✅] ~~[MongoDB ID is displayed as “House No”](client/src/pages/HomeDetailPage.jsx#L149)~~ | Replaced with a required guest `capacity` badge on `HomeDetailPage` (and capacity line on `HomeCard`), collected in `HomeFormPage`, validated in `Models/home.js` & `hostApiController.js`, and backfilled for existing homes via `scripts/backfillHomeCapacity.js`. |
| [Photos are stored on the local filesystem](middleware/uploadPhoto.js#L21) | If deployment storage is ephemeral, use persistent storage such as Cloudinary or a persistent disk. See [Render's storage documentation](https://render.com/docs/disks). |
| Repeated fetch logic | Use the existing [API helper](client/src/api.js) consistently for requests and error handling. |

## 4. Features that would make the project impressive

These priorities and difficulty estimates reflect their value for a MERN internship demo.

| Priority | Feature | Internship value | Difficulty |
|---|---|---|---|
| 1 | Complete booking system | ⭐⭐⭐⭐⭐ | Medium–Hard |
| 2 | Search, filtering, and pagination | ⭐⭐⭐⭐⭐ | Medium |
| 3 | Professional responsive UI | ⭐⭐⭐⭐⭐ | Medium |
| 4 | Automated API tests | ⭐⭐⭐⭐⭐ | Medium |
| 5 | Host analytics dashboard | ⭐⭐⭐⭐⭐ | Medium |
| 6 | Reviews and ratings | ⭐⭐⭐⭐ | Medium |
| 7 | Multiple property image uploads | ⭐⭐⭐⭐ | Medium |
| 8 | Email verification and password reset | ⭐⭐⭐⭐ | Medium |
| 9 | Payment integration in test mode | ⭐⭐⭐⭐ | Hard |
| 10 | Interactive location map | ⭐⭐⭐ | Medium |
| 11 | Real-time guest-host chat | ⭐⭐⭐ | Hard |

### Feature 1 — Complete booking system

A guest should be able to do all of the following.

- Select check-in and check-out dates.
- Select the number of guests.
- See available and unavailable dates.
- View the calculated total price.
- Confirm a reservation.
- View upcoming and previous bookings.
- Cancel a booking.

The backend should calculate the price independently and prevent overlapping reservations, including when two guests try to book the same home simultaneously.

**This could be your strongest technical interview topic.** You could explain database relationships, date validation, concurrency, and [MongoDB atomicity](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/).

### Feature 2 — Search and filters

Add a search bar and filters for the following criteria.

- Location
- Check-in and check-out dates
- Number of guests
- Minimum and maximum price
- Property type
- Amenities
- Rating
- Price sorting

Implement filtering and pagination on the backend. Keep selected filters in URL query parameters so guests can share searches and return to the same results.

This would demonstrate practical MongoDB querying and React state management.

### Feature 3 — Host dashboard

Give hosts a dedicated dashboard with useful statistics. The figures below are illustrative.

| Total properties | Total bookings | Booking revenue | Average rating |
|---:|---:|---:|---:|
| 12 | 48 | $4,250 | 4.8 ⭐ |

Include a monthly revenue chart, upcoming reservations, and the most-booked properties. Limit each host's statistics to their own listings.

This is an excellent opportunity to learn **MongoDB aggregation pipelines**.

### Feature 4 — Reviews and ratings

The [Home schema](Models/home.js#L19) already has a `rating` field. A complete review system could include these features.

- Star ratings and written reviews.
- Reviews restricted to guests who completed a stay.
- One review per completed booking.
- Automatic average rating calculation.
- Edit and delete permissions for review authors.

## 5. How to improve the UI

The rose-and-white theme looks clean, and the desktop property cards have consistent spacing. The homepage currently opens with **Registered Homes**, which makes it feel like a property management screen. A search-first homepage would help guests find a place to stay.

### Suggested homepage layout

```text
┌──────────────────────────────────────────────────────┐
│  StayNest          Explore     Favourites    Profile │
├──────────────────────────────────────────────────────┤
│                                                      │
│             Find your next perfect stay              │
│         Discover beautiful homes across Pakistan     │
│                                                      │
│  [ Location ] [ Check-in ] [ Check-out ] [ Guests ]  │
│                       [ Search ]                     │
│                                                      │
├──────────────────────────────────────────────────────┤
│  Trending destinations                               │
│                                                      │
│   [ Hunza ]   [ Murree ]   [ Lahore ]   [ Swat ]     │
│                                                      │
├──────────────────────────────────────────────────────┤
│  Explore stays                         [ Filters ]   │
│                                                      │
│    [ Property ]    [ Property ]    [ Property ]      │
│    [ Property ]    [ Property ]    [ Property ]      │
│                                                      │
├──────────────────────────────────────────────────────┤
│                      Footer                          │
└──────────────────────────────────────────────────────┘
```

A Pakistan-focused travel marketplace is one possible way to give StayNest its own identity.

### Specific visual improvements

- Add a custom logo and favicon.
- Introduce a homepage search section.
- Use high-quality, distinct photographs for each property.
- Display ratings, guest capacity, bedrooms, and amenities.
- Add an image gallery to property detail pages.
- Place a booking calendar and price breakdown alongside property details.
- Replace plain loading text with skeleton loaders.
- Use toast notifications for successful actions.
- Add a mobile navigation menu.
- Replace browser confirmation dialogs with styled confirmation modals.

You can make these improvements with the existing CSS Modules setup.

## 6. Improvements that demonstrate engineering skills

### Automated testing

The [root test script](package.json#L10) still contains the default failing command. Start with API integration tests covering the following cases.

- Successful registration and login.
- Duplicate email registration.
- Unauthorized access.
- Guests attempting host-only actions.
- Hosts attempting to manage properties they do not own.
- Invalid booking dates.
- Overlapping reservations, including simultaneous requests.
- Booking cancellation.

Then add GitHub Actions to run tests and builds automatically.

### Better code organization

- Use the existing shared API helper.
- Centralize repeated image fallback logic.
- Confirm whether [Models/favourite.js](Models/favourite.js) is still used before removing it.
- Move lengthy learning explanations into the existing notes files while retaining helpful code comments.
- Standardize the spelling of `favourites` and `favorites` across the application, accounting for data already stored in MongoDB.
- Apply consistent server-side validation.

### Technologies worth learning through this project

| Technology | Where to use it |
|---|---|
| RTK Query | API fetching, caching, and synchronization |
| MongoDB aggregation | Dashboard analytics |
| Cloudinary | Property image management |
| Vitest and Supertest | Automated testing |
| GitHub Actions | Continuous integration |
| TypeScript | Gradual type safety improvements |
| Socket.IO | Optional real-time messaging |

Keep the existing session authentication. You can demonstrate MERN authentication skills with the current approach without migrating to JWT.

## 7. GitHub presentation

**At the time of review, the public GitHub repository opened on the older EJS version.**

| Branch | Version |
|---|---|
| [main](https://github.com/MustafaOfficial/deployed-staynest-homes/tree/main) | Default branch with the EJS application |
| [react-refactoring](https://github.com/MustafaOfficial/deployed-staynest-homes/tree/react-refactoring) | MERN application with the React client |

A recruiter opening the repository could miss the React work. Once the React version is ready, make it the default version and add a professional root README containing the following.

- Live demo link.
- Desktop and mobile screenshots.
- Project description.
- Feature list.
- Technology stack.
- Architecture diagram.
- Database relationships.
- API documentation.
- Local installation instructions.
- Demo guest and host access using isolated sample data.
- Technical challenges and how you solved them.

The [client README](client/README.md) is still the default Vite template. [GitHub's README guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) explains how a project README is displayed to repository visitors.

## 8. What to skip for now

- AI chatbot
- Microservices
- Kubernetes
- GraphQL migration
- Complex admin panel
- Real-money payment processing
- Complete framework rewrites

These additions would take time away from finishing the core application.

## 9. How to describe the project on your CV

**Use only the bullets that describe features you have implemented and verified.** The example below assumes the recommended core features are complete.

### StayNest Homes | MERN Stack Vacation Rental Platform

- Developed a full-stack property rental platform using MongoDB, Express.js, React, Node.js, and Redux Toolkit.
- Migrated a server-rendered EJS application to a React SPA backed by REST APIs.
- Implemented session-based authentication, role-based access control, and property ownership authorization.
- Developed reservation management with availability checks, price calculation, and double-booking prevention.
- Built property search, filtering, pagination, and host analytics using MongoDB aggregation.
- Added automated API integration tests and continuous integration using GitHub Actions.

## Final recommendation

Focus on these five improvements before expanding the scope further.

1. **Build the complete booking system.**
2. **Add search, filters, and pagination.**
3. **Improve the homepage, property details, and mobile experience.**
4. **Add automated tests and a host dashboard.**
5. **Publish a polished GitHub repository and a working live demo.**

For an interview demo, create a property as a host, find and book it as a guest, show that a conflicting reservation is prevented, and then show the reservation in the host dashboard.

That single demonstration would cover all four parts of the MERN stack.

## Verification and limitations

- The React production build (`vite build`) passed cleanly.
- All backend JavaScript files (including `middleware/isHomeOwner.js`, `scripts/backfillHomeOwners.js`, and `scripts/migrateHomePrices.js`) passed `node --check` syntax checks.
- The frontend linter reported `0` errors and one warning about a synchronous state update inside an effect in [HomeFormPage.jsx](client/src/pages/HomeFormPage.jsx#L51).
- Isolated schema and controller checks verified positive-integer price validation (`createHome`, `updateHome`, and `Home` Mongoose schema), and all legacy MongoDB string prices were migrated to numbers.
- Browser UI checks from the initial review used sample listings at desktop and 390px mobile widths.
