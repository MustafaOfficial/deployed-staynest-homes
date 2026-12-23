/**
 * JSON API controller for public home browsing endpoints (/api/homes/*).
 *
 * Mirrors the read-only home queries from storeController.js, but returns
 * JSON payloads for the React frontend instead of rendering EJS templates.
 */
const mongoose = require("mongoose");
const Home = require("../../Models/home");
// Booking model, used by getBookedDates to find dates that are already taken
const Booking = require("../../Models/booking");

/**
 * GET /api/homes
 * Fetches all home listings from MongoDB and returns them as JSON.
 */
exports.getHomes = async (req, res) => {
  try {
    // Populate only the host's public name fields so HomeCard can show "Hosted by First Last"
    // without exposing sensitive User fields like email or password.
    const homes = await Home.find().populate("host", "firstName lastName");
    return res.json({ homes });
  } catch (err) {
    console.error("Error fetching homes in API:", err);
    return res.status(500).json({
      message: "Failed to fetch homes. Please try again later.",
    });
  }
};

/**
 * GET /api/homes/:homeId
 * Fetches a single home by its MongoDB _id.
 * Returns 404 JSON if the ID format is invalid or no matching home exists.
 */
exports.getHomeById = async (req, res) => {
  const { homeId } = req.params;

  // Validate ObjectId format first so malformed IDs return 404 instead of throwing a Mongoose CastError
  if (!mongoose.Types.ObjectId.isValid(homeId)) {
    return res.status(404).json({ message: "Home not found." });
  }

  try {
    // Only share the host's contact details (email and phone) with logged-in users.
    // Logged-out visitors only receive the host's public name so contact info stays off the wire.
    const isLoggedIn = Boolean(req.session?.isLoggedIn && req.session?.user);
    const hostFields = isLoggedIn
      ? "firstName lastName email phone"
      : "firstName lastName";

    const home = await Home.findById(homeId).populate("host", hostFields);
    if (!home) {
      return res.status(404).json({ message: "Home not found." });
    }

    return res.json({ home });
  } catch (err) {
    console.error("Error fetching home by ID in API:", err);
    return res.status(500).json({
      message: "Failed to fetch home details. Please try again later.",
    });
  }
};

/**
 * GET /api/homes/:homeId/booked-dates
 * Public endpoint used by the Reserve page to show which dates are already taken.
 *
 * Returns only confirmed bookings that have not finished yet (checkOut after today),
 * sorted by check-in. For privacy it returns ONLY the dates, never who booked
 * or how much they paid.
 * Response: { bookedDates: [{ checkIn: "2027-01-10", checkOut: "2027-01-13" }, ...] }
 */
exports.getBookedDates = async (req, res) => {
  const { homeId } = req.params;

  // Reject malformed IDs before querying MongoDB
  if (!mongoose.isValidObjectId(homeId)) {
    return res.status(400).json({ message: "Invalid home ID." });
  }

  try {
    // Today at UTC midnight (bookings store dates as UTC midnight too)
    const now = new Date();
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );

    const bookings = await Booking.find({
      home: homeId,
      status: "confirmed",
      // Stays that end today or earlier no longer block anything, so skip them
      checkOut: { $gt: today },
    })
      // select() limits the fields returned, so guest/price data never leaves the server
      .select("checkIn checkOut")
      .sort({ checkIn: 1 });

    // Convert Dates back to "YYYY-MM-DD" strings, the same format <input type="date"> uses
    const bookedDates = bookings.map((b) => ({
      checkIn: b.checkIn.toISOString().slice(0, 10),
      checkOut: b.checkOut.toISOString().slice(0, 10),
    }));

    return res.json({ bookedDates });
  } catch (err) {
    console.error("Error fetching booked dates in API:", err);
    return res.status(500).json({
      message: "Failed to fetch booked dates. Please try again later.",
    });
  }
};
