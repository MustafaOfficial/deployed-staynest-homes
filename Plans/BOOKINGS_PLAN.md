# Reservations (Bookings) — Implementation Plan

Goal: complete **Priority 1** of `MERN_INTERNSHIP_REPORT.md`, which covers dates, server-calculated totals, cancellation, double-booking prevention and real "Your Bookings" data.

## Decisions (agreed)

| Topic | Decision |
| --- | --- |
| Who can book | Any logged-in user (no restriction, hosts can book their own homes) |
| Cancellation | **Soft cancel** (`status: "cancelled"`), allowed **only before check-in** |
| Date picker | Native `<input type="date">` plus a list of already-booked ranges |
| Double-booking prevention | Simple overlap query before saving (no transactions) |
| Show booked dates | Yes, a simple list on the Reserve page |
| Host view | Yes, a basic "Bookings for my homes" list |
| Check-in / check-out times | Fixed house rule: **arrive from 2:00 PM**, **leave by 11:00 AM**. Display text only: no time picker and no backend change. |

## Key rules (enforced on the server)

- Dates arrive as `"YYYY-MM-DD"` strings and are stored as UTC-midnight `Date`s.
- `checkIn >= today` and `checkOut > checkIn`.
- `nights = (checkOut - checkIn) / 1 day`, and `totalPrice = nights × home.price`. The client never sends the price.
- Two stays **overlap** when `existing.checkIn < new.checkOut` **and** `existing.checkOut > new.checkIn`. Only `confirmed` bookings count, and an overlap returns **409 Conflict**.
- Cancel: only the booking's guest, only if `status === "confirmed"` and `checkIn > today`.

## Check-in / check-out timing display (frontend only)

Bookings store **dates only**. The times are a fixed house rule that is only displayed. This is why Guest A can leave on the 13th and Guest B can arrive on the same day.

**Main message: real dates filled in.** Show it on the **ReservePage** (updates live as dates are picked) and on each **BookingsPage** card:

> 🟢 **Arrive:** Sunday, 10 Jan 2027, from 2:00 PM
> 🔴 **Leave:** Wednesday, 13 Jan 2027, by 11:00 AM
> **3 nights** × \$100 = **\$300**

**Footnote: general rule.** Show it in small text at the bottom of the **ReservePage** and **BookingsPage**:

> You can enter the home from **2:00 PM on your check-in day**.
> You must leave the home by **11:00 AM on your check-out day**.

## New API endpoints

| Method | URL | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/bookings` | logged in | Create a booking |
| GET | `/api/bookings` | logged in | My bookings (with home populated) |
| PATCH | `/api/bookings/:id/cancel` | logged in, owner | Soft-cancel a booking |
| GET | `/api/homes/:homeId/booked-dates` | public | Confirmed future ranges for a home |
| GET | `/api/host/bookings` | host | Bookings for homes I own |

## Steps (one per response)

- [✅] 1. Create `Models/booking.js` (home, guest, checkIn, checkOut, nights, pricePerNight, totalPrice, status, timestamps)
- [✅] 2. Create `controllers/api/bookingsApiController.js` with `createBooking` (validation, total, overlap check)
- [✅] 3. Add `getMyBookings` and `cancelBooking` to the bookings controller
- [✅] 4. Create `routes/api/bookingsApiRouter.js` and mount it in `app.js` behind `isAuth`
- [✅] 5. Add the public `GET /api/homes/:homeId/booked-dates` endpoint
- [✅] 6. Add the host `GET /api/host/bookings` endpoint
- [✅] 7. Update the Home delete hook so deleting a home also removes its bookings
- [✅] 8. Manually test the API (Postman/Thunder Client checklist: valid, past date, overlap → 409, cancel, cancel someone else's → 403/404)
- [✅] 9. ReservePage: add check-in/check-out date inputs, live estimate, the booked-ranges list, the Arrive/Leave message and the timing footnote
- [✅] 10. ReservePage: submit the booking, show 400/409 errors, redirect to `/bookings` on success
- [✅] 11. BookingsPage: list upcoming / past / cancelled bookings with the Arrive/Leave message on each card, a Cancel button and the timing footnote
- [✅] 12. Host "Bookings for my homes" page (`/host/bookings`) plus a navbar link, then a final end-to-end check
