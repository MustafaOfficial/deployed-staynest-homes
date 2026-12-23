/**
 * Express router for bookings JSON API routes mounted at /api/bookings.
 * Protected by the isAuth middleware when mounted in app.js, so every
 * handler can rely on req.session.user being present.
 */
const express = require("express");
const bookingsApiController = require("../../controllers/api/bookingsApiController");

const bookingsApiRouter = express.Router();

// Get the logged-in user's bookings (confirmed + cancelled)
bookingsApiRouter.get("/", bookingsApiController.getMyBookings);

// Create a new booking: body { homeId, checkIn, checkOut }
bookingsApiRouter.post("/", bookingsApiController.createBooking);

// Soft-cancel one of the logged-in user's bookings (PATCH = partial update: only status changes)
bookingsApiRouter.patch("/:bookingId/cancel", bookingsApiController.cancelBooking);

module.exports = bookingsApiRouter;
