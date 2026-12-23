/**
 * JSON API controller for bookings (/api/bookings/*).
 *
 * All routes using this controller are protected by the isAuth middleware
 * (mounted in app.js in Step 4), so req.session.user._id is guaranteed to exist.
 */
const mongoose = require("mongoose");
const Booking = require("../../Models/booking");
const Home = require("../../Models/home");

// Number of milliseconds in one day, used to convert a date difference into nights
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Converts a "YYYY-MM-DD" string (what <input type="date"> sends) into a Date at
 * UTC midnight. Returns null if the string is missing or not a real calendar date.
 *
 * Why UTC midnight? So every date is stored the same way no matter which time zone
 * the server or user is in, which keeps the nights maths and overlap checks exact.
 */
function parseDateOnly(value) {
  // Must look exactly like 2027-01-10
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(value + "T00:00:00.000Z");

  // Reject impossible dates like 2027-02-31 (JS would roll them over to March),
  // by checking the Date converts back to the exact same string
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return null;
  }

  return date;
}

/**
 * Returns today's date at UTC midnight, used to reject check-in dates in the past.
 */
function todayUtc() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

/**
 * POST /api/bookings
 * Body: { homeId, checkIn: "YYYY-MM-DD", checkOut: "YYYY-MM-DD" }
 *
 * 1. Validates the home ID and the dates.
 * 2. Loads the home to get its current nightly price.
 * 3. Rejects the request with 409 if a confirmed booking overlaps these dates.
 * 4. Calculates nights and totalPrice on the server and saves the booking.
 */
exports.createBooking = async (req, res) => {
  const { homeId, checkIn, checkOut } = req.body;

  // --- 1. Validate input -------------------------------------------------
  if (!mongoose.isValidObjectId(homeId)) {
    return res.status(400).json({ message: "Invalid home ID." });
  }

  const checkInDate = parseDateOnly(checkIn);
  const checkOutDate = parseDateOnly(checkOut);

  if (!checkInDate || !checkOutDate) {
    return res
      .status(400)
      .json({ message: "Please provide valid check-in and check-out dates." });
  }

  // Guests cannot book a stay that starts in the past
  if (checkInDate < todayUtc()) {
    return res
      .status(400)
      .json({ message: "Check-in date cannot be in the past." });
  }

  // Check-out must be at least one day after check-in (minimum 1 night)
  if (checkOutDate <= checkInDate) {
    return res
      .status(400)
      .json({ message: "Check-out must be after check-in." });
  }

  try {
    // --- 2. Load the home (source of truth for the price) ------------------
    const home = await Home.findById(homeId);
    if (!home) {
      return res.status(404).json({ message: "Home not found." });
    }

    // --- 3. Double-booking prevention --------------------------------------
    // Two stays overlap when the existing one starts before the new one ends
    // AND ends after the new one starts. Using strict < and > means a guest may
    // check in on the same day the previous guest checks out.
    // Only "confirmed" bookings block dates; cancelled ones are ignored.
    const clash = await Booking.findOne({
      home: home._id,
      status: "confirmed",
      checkIn: { $lt: checkOutDate },
      checkOut: { $gt: checkInDate },
    });

    if (clash) {
      return res.status(409).json({
        message: "These dates are already booked. Please choose different dates.",
      });
    }

    // --- 4. Server-side price calculation ----------------------------------
    // Any price sent by the browser is ignored; we always use the home's stored price
    const nights = Math.round((checkOutDate - checkInDate) / ONE_DAY_MS);
    const pricePerNight = home.price;
    const totalPrice = nights * pricePerNight;

    const booking = await Booking.create({
      home: home._id,
      guest: req.session.user._id,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      nights,
      pricePerNight,
      totalPrice,
    });

    // 201 Created + the saved booking so the frontend can show a confirmation
    return res.status(201).json({ message: "Booking confirmed.", booking });
  } catch (err) {
    console.error("Error creating booking in API:", err);
    return res.status(500).json({
      message: "Failed to create booking. Please try again later.",
    });
  }
};

/**
 * GET /api/bookings
 * Returns every booking made by the logged-in user (confirmed and cancelled),
 * newest check-in first, with the related Home document filled in so the
 * frontend can show the home's name, photo and location.
 */
exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ guest: req.session.user._id })
      // Only pull the home fields the Bookings page needs (keeps the response small)
      .populate("home", "name location photoUrl price")
      // -1 = descending, so the latest stays appear at the top
      .sort({ checkIn: -1 });

    return res.json({ bookings });
  } catch (err) {
    console.error("Error fetching bookings in API:", err);
    return res.status(500).json({
      message: "Failed to fetch bookings. Please try again later.",
    });
  }
};

/**
 * PATCH /api/bookings/:bookingId/cancel
 * Soft-cancels a booking: sets status to "cancelled" instead of deleting it,
 * so the history is kept and the dates become free for other guests.
 *
 * Rules:
 * - Only the guest who made the booking may cancel it.
 * - Only "confirmed" bookings can be cancelled (no double cancel).
 * - Only before check-in (check-in must be after today).
 */
exports.cancelBooking = async (req, res) => {
  const { bookingId } = req.params;

  // Reject malformed IDs before querying MongoDB
  if (!mongoose.isValidObjectId(bookingId)) {
    return res.status(400).json({ message: "Invalid booking ID." });
  }

  try {
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found." });
    }

    // Ownership check: booking.guest is an ObjectId, so compare as strings
    if (booking.guest.toString() !== req.session.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You can only cancel your own bookings." });
    }

    if (booking.status === "cancelled") {
      return res
        .status(400)
        .json({ message: "This booking is already cancelled." });
    }

    // Stays that start today or have already started/finished cannot be cancelled
    if (booking.checkIn <= todayUtc()) {
      return res.status(400).json({
        message: "Bookings can only be cancelled before the check-in date.",
      });
    }

    // Soft cancel: keep the document, just change its status
    booking.status = "cancelled";
    await booking.save();

    return res.json({ message: "Booking cancelled.", booking });
  } catch (err) {
    console.error("Error cancelling booking in API:", err);
    return res.status(500).json({
      message: "Failed to cancel booking. Please try again later.",
    });
  }
};
