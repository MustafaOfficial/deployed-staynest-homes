# StayNest Homes — MERN internship project review

**Reviewed on December 19, 2026** · Branch `react-refactoring` · Commit `62eaa14` plus local changes

StayNest already has a solid foundation for a MERN internship portfolio. The biggest opportunity is to turn the existing property listings into a complete booking platform.

This review covers the React frontend, Express backend, MongoDB models, authentication, Redux store, user interface, and public GitHub repository. I also checked the interface at desktop and mobile widths using sample data.

## 1. Current project assessment

These ratings reflect my judgment of the code and interface at the time of review. They are subjective estimates of portfolio readiness.

| Area | Rating | Assessment |
|---|---|---|
| Backend architecture | 8/10 | Good separation of controllers, routes, models, and middleware |
| Authentication | 8/10 | bcrypt, sessions, MongoDB session storage, and role checks |
| React | 7/10 | Reusable components, routing, and React Hook Form |
| Redux Toolkit | 6/10 | Good foundation, with inconsistent favourites state |
| Database design | 5/10 | Missing property ownership and booking relationships |
| UI/UX | 6/10 | Clean desktop design, limited booking functionality, and mobile navigation issues |
| Security | 5/10 | Good foundations, with an important authorization gap |
| Testing | 1/10 | No automated test suite |
| GitHub presentation | 3/10 | Missing project README and an older version on the default branch |

**Overall portfolio readiness is 6/10.** Completing the core booking experience and demonstrating that it works would make this a much stronger internship project.

## 2. What you have already done well

Several existing features are worth discussing in an interview.

- Session-based authentication with MongoDB persistence.
- Password hashing using bcrypt.
- Guest and host roles.
- Protected frontend routes and backend middleware.
- REST API architecture.
- Image uploads using Multer.
- React Hook Form with validation.
- Redux Toolkit for authentication and favourites.
- MongoDB references and automatic favourites cleanup when a home is deleted.
- Migration from EJS to React.
- Helmet integration in the local changes reviewed.

The **EJS-to-React migration** is particularly worth highlighting. You can explain how you converted a server-rendered application into a React single-page application backed by Express APIs, how you restored sessions after a refresh, and how you handled protected routes.

## 3. Critical issues to fix first

### A. Hosts can modify other hosts' properties

This is the most important backend issue I found.

The [Home model](Models/home.js#L4) has no owner field. The [host dashboard query](controllers/api/hostApiController.js#L15) retrieves every home. The [update](controllers/api/hostApiController.js#L95) and [delete](controllers/api/hostApiController.js#L155) operations identify a property by its ID alone.

The existing middleware checks whether the user is a host. The API also needs to check whether that host owns the property. Assign ownership from the authenticated session when a home is created, then restrict the host dashboard, edits, and deletions to that owner's properties.

This is a good interview example of [object-level authorization, as described by OWASP](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/).

### B. The booking system is incomplete

I walked through the current reservation flow.

**Home → Details → Reserve Now → View Bookings → Empty page**

[ReservePage.jsx](client/src/pages/ReservePage.jsx#L114) offers navigation links after the property summary. [BookingsPage.jsx](client/src/pages/BookingsPage.jsx#L6) displays a static heading and subtitle. The project has no booking model or booking API.

**A working reservation flow should be your biggest feature investment.**

### C. Additional issues

| Issue | Recommended improvement |
|---|---|
| [Price is stored as a string](Models/home.js#L6) | Store a validated numeric amount. In an isolated test, the schema accepted `-15`, `0`, and `free text` as nightly prices. |
| [Mobile navigation overflows](client/src/components/Navbar.module.css#L14) | Add a responsive menu. At 390px, Logout was off-screen for guests and clipped for hosts. |
| [Favourites lose their visual state](client/src/components/FavouriteButton.jsx#L17) | Keep saved properties in sync through Redux so the heart reflects the saved state after navigation and refresh. |
| [Email normalization differs between signup and login](validators/authValidator.js#L21) | Apply the same normalization in both flows. In an isolated test, signup lowercased a mixed-case email and login preserved its original case. |
| [MongoDB ID is displayed as “House No”](client/src/pages/HomeDetailPage.jsx#L149) | Use that space for useful property details such as capacity and bedrooms. |
| [Photos are stored on the local filesystem](middleware/uploadPhoto.js#L21) | If deployment storage is ephemeral, use persistent storage such as Cloudinary or a persistent disk. See [Render's storage documentation](https://render.com/docs/disks). |
| Repeated fetch logic | Use the existing [API helper](client/src/api.js) consistently for requests and error handling. |

## 4. Features that would make the project impressive

These priorities and difficulty estimates reflect their value for a MERN internship demo.

| Priority | Feature | Internship value | Difficulty |
|---|---|---|---|
| 1 | Property ownership and authorization | ⭐⭐⭐⭐⭐ | Easy–Medium |
| 2 | Complete booking system | ⭐⭐⭐⭐⭐ | Medium–Hard |
| 3 | Search, filtering, and pagination | ⭐⭐⭐⭐⭐ | Medium |
| 4 | Professional responsive UI | ⭐⭐⭐⭐⭐ | Medium |
| 5 | Automated API tests | ⭐⭐⭐⭐⭐ | Medium |
| 6 | Host analytics dashboard | ⭐⭐⭐⭐⭐ | Medium |
| 7 | Reviews and ratings | ⭐⭐⭐⭐ | Medium |
| 8 | Multiple property image uploads | ⭐⭐⭐⭐ | Medium |
| 9 | Email verification and password reset | ⭐⭐⭐⭐ | Medium |
| 10 | Payment integration in test mode | ⭐⭐⭐⭐ | Hard |
| 11 | Interactive location map | ⭐⭐⭐ | Medium |
| 12 | Real-time guest-host chat | ⭐⭐⭐ | Hard |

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

The [Home schema](Models/home.js#L8) already has a `rating` field. A complete review system could include these features.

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

Focus on these six improvements before expanding the scope further.

1. **Fix property ownership and authorization.**
2. **Build the complete booking system.**
3. **Add search, filters, and pagination.**
4. **Improve the homepage, property details, and mobile experience.**
5. **Add automated tests and a host dashboard.**
6. **Publish a polished GitHub repository and a working live demo.**

For an interview demo, create a property as a host, find and book it as a guest, show that a conflicting reservation is prevented, and then show the reservation in the host dashboard.

That single demonstration would cover all four parts of the MERN stack.

## Verification and limitations

- The React production build passed in memory.
- All 18 backend JavaScript files passed syntax checks.
- The frontend linter reported one warning about a synchronous state update inside an effect in [HomeFormPage.jsx](client/src/pages/HomeFormPage.jsx#L49).
- Browser checks used sample listings and simulated guest, host, and visitor sessions at desktop and 390px mobile widths.
- Price validation and email normalization were checked in isolation.
- The live MongoDB database and deployed application were outside the scope of testing.
- The review made no changes to application code.
