# StayNest Homes — MERN Internship Readiness Report

**Assessment — 7/10.** StayNest is already worth listing on a graduate CV as a property listing app. Completing reservations would make it a stronger interview project.

## What works well

- React and Redux Toolkit manage authentication state and saved favourites.
- Express and MongoDB support session-based authentication, password hashing and guest and host roles.
- Hosts can create, edit and delete listings, upload photos and manage their own properties. The server checks ownership.
- The backend separates routes, controllers, middleware and Mongoose models.

## Five priorities

| Priority | Recommendation | What it demonstrates |
| --- | --- | --- |
| 1 | Complete reservations. The Reserve page only shows a summary, and Your Bookings is static. Add dates, server-calculated totals, cancellation and double-booking prevention. | Business rules and data integrity |
| 2 | Add location search, price filters, sorting and pagination. The API currently returns every home. | MongoDB queries and React UI state |
| 3 | Let guests review completed stays and calculate ratings from their reviews. | Data relationships and permissions |
| 4 | Add automated API tests for login, listing ownership and overlapping bookings. The current test script is a placeholder. | Testing and error handling |
| 5 | Build a host dashboard showing upcoming stays, occupancy and booking revenue. | MongoDB aggregation and charts |

## Other improvements

Reuse the existing `client/src/api.js` helper for consistent error handling, move uploaded photos to persistent cloud storage and remove unused code. Optional additions include interactive maps, confirmation emails, password recovery and Stripe payments in test mode.

## CV wording you can use today

**StayNest Homes | MERN property listing application**

- Built a property listing app with React, Redux Toolkit, Node.js, Express and MongoDB, featuring photo uploads and saved favourites.
- Implemented session-based authentication and server-side ownership checks so hosts can manage only their own listings.

## CV bullet to add once bookings are implemented and tested

- Developed a reservation API that calculates stay totals, prevents overlapping bookings and supports cancellations.

*This assessment is based on source inspection and frontend linting. Linting reported one warning in HomeFormPage.jsx. The review excluded Markdown files and did not include end-to-end testing.*
