# Bookings API — Manual Test Checklist (Step 8)

Use **Postman** or **Thunder Client** (a VS Code extension). Both keep the session cookie after you log in, so later requests are treated as logged in.

> [!IMPORTANT]
> These tests write to the database configured in `.env`. Use a test or dev database if you have one.

## Setup

1. Start the server with `npm run dev`. It should show `Server is listening on http://localhost:3001`.
2. Use two accounts:
   - **Guest A**, a normal user
   - **Guest B**, a second user, used for the "someone else's booking" test
   - one of them (or a third account) must be a **host** who owns at least one home
3. Get a home ID by calling `GET http://localhost:3001/api/homes` and copying one `_id`. It's called `HOME_ID` below.
4. For every request that has a body: Body → **JSON**.

> Dates: today is **2026-12-21**, so the examples use January 2027.

---

## A. Not logged in

| ✅ | Request | Body | Expected |
| --- | --- | --- | --- |
| [ ] | `GET /api/bookings` | – | **401** "Unauthorized. Please log in." |
| [ ] | `GET /api/homes/HOME_ID/booked-dates` | – | **200** `{ bookedDates: [] }` (public route) |

## B. Log in as Guest A

`POST /api/auth/login` with body `{ "email": "...", "password": "..." }`. Expect **200**.

## C. Create bookings (`POST /api/bookings`)

| ✅ | Case | Body | Expected |
| --- | --- | --- | --- |
| [ ] | Valid | `{ "homeId": "HOME_ID", "checkIn": "2027-01-10", "checkOut": "2027-01-13" }` | **201**, `nights: 3`, `totalPrice = 3 × price`, `status: "confirmed"`. **Copy `booking._id` as `BOOKING_ID`** |
| [ ] | Price is ignored | same as valid but dates `2027-02-01` → `2027-02-02` and add `"totalPrice": 1` | **201**, and `totalPrice` is still the real price |
| [ ] | Full overlap | `2027-01-10` → `2027-01-13` | **409** "These dates are already booked..." |
| [ ] | Partial overlap | `2027-01-12` → `2027-01-15` | **409** |
| [ ] | Back-to-back (allowed) | `2027-01-13` → `2027-01-15` | **201** (check in on the previous check-out day) |
| [ ] | Past date | `2026-12-01` → `2026-12-03` | **400** "Check-in date cannot be in the past." |
| [ ] | Check-out before check-in | `2027-03-10` → `2027-03-08` | **400** "Check-out must be after check-in." |
| [ ] | Same day (0 nights) | `2027-03-10` → `2027-03-10` | **400** |
| [ ] | Impossible date | `2027-02-30` → `2027-03-02` | **400** "Please provide valid..." |
| [ ] | Bad home ID | `"homeId": "abc"` | **400** "Invalid home ID." |
| [ ] | Unknown home | a valid-looking ID such as `"64b000000000000000000000"` | **404** "Home not found." |

## D. List and booked dates

| ✅ | Request | Expected |
| --- | --- | --- |
| [ ] | `GET /api/bookings` | **200**, Guest A's bookings, newest check-in first, each with `home.name`, `home.location` etc. |
| [ ] | `GET /api/homes/HOME_ID/booked-dates` | **200**, ranges like `{ "checkIn": "2027-01-10", "checkOut": "2027-01-13" }`, and **no** guest or price fields |

## E. Cancel (`PATCH /api/bookings/BOOKING_ID/cancel`, no body)

| ✅ | Case | Expected |
| --- | --- | --- |
| [ ] | Cancel own booking | **200**, `status: "cancelled"` |
| [ ] | Cancel it again | **400** "already cancelled" |
| [ ] | Book the freed dates again: `POST` `2027-01-10` → `2027-01-13` | **201** (cancelled bookings no longer block dates) |
| [ ] | `booked-dates` again | the cancelled range is gone, and the new booking is listed |
| [ ] | Bad ID: `PATCH /api/bookings/abc/cancel` | **400** |
| [ ] | Unknown ID: `PATCH /api/bookings/64b000000000000000000000/cancel` | **404** |

## F. Someone else's booking

1. `POST /api/auth/logout`, then log in as **Guest B**.
2. Run the checks below. Use a confirmed `BOOKING_ID` belonging to Guest A.

| ✅ | Case | Expected |
| --- | --- | --- |
| [ ] | `PATCH /api/bookings/<Guest A's booking>/cancel` | **403** "You can only cancel your own bookings." |
| [ ] | `GET /api/bookings` | Guest A's bookings are **not** listed |

## G. Host endpoint (`GET /api/host/bookings`)

| ✅ | Logged in as | Expected |
| --- | --- | --- |
| [ ] | a guest | **403** (blocked by `isHost`) |
| [ ] | the host who owns `HOME_ID` | **200**, includes the bookings made on that home |
| [ ] | a host who does not own it | **200**, but those bookings are **not** included |

## H. Delete hook (Step 7)

1. As the owner host, call `DELETE /api/host/homes/HOME_ID`.
2. Log back in as Guest A and call `GET /api/bookings`.

| ✅ | Check | Expected |
| --- | --- | --- |
| [ ] | Guest A's bookings for that home | gone (no entries with `home: null`) |

> [!TIP]
> Tick each row with `[✅]` as you go. If anything returns an unexpected status, paste the request and response into the chat.
