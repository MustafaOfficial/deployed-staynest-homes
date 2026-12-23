const mongoose = require("mongoose");

/**
 * Booking model: one reservation of a Home by a User for a date range.
 *
 * Important design choices:
 * - checkIn / checkOut are stored as UTC-midnight Dates (e.g. 2027-01-10T00:00:00Z)
 *   so "nights" maths and overlap checks are not affected by time zones.
 * - checkOut is the departure day and is NOT a night stayed
 *   (10 Jan -> 13 Jan = 3 nights), so another guest may check in on 13 Jan.
 * - nights, pricePerNight and totalPrice are calculated by the SERVER and saved
 *   here. Saving pricePerNight freezes the price at booking time, so a host
 *   changing the home's price later does not change existing bookings.
 * - status uses "soft cancel": cancelling sets status to "cancelled" instead of
 *   deleting the document, so the booking history is kept.
 */
const bookingSchema = new mongoose.Schema(
  {
    // The home being reserved (ref must match mongoose.model("Home"))
    home: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Home",
      required: true,
    },
    // The logged-in user who made the booking
    guest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // First night of the stay (UTC midnight)
    checkIn: {
      type: Date,
      required: [true, "Check-in date is required"],
    },
    // Departure day (UTC midnight); must be after checkIn (checked in the controller)
    checkOut: {
      type: Date,
      required: [true, "Check-out date is required"],
    },
    // Number of nights = (checkOut - checkIn) in days, at least 1
    nights: {
      type: Number,
      required: true,
      min: [1, "A booking must be at least 1 night"],
    },
    // Copy of home.price at the moment of booking (frozen price)
    pricePerNight: {
      type: Number,
      required: true,
      min: 1,
    },
    // nights × pricePerNight, calculated on the server (never trusted from the client)
    totalPrice: {
      type: Number,
      required: true,
      min: 1,
    },
    // "confirmed" bookings block dates; "cancelled" bookings free them again
    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
  },
  {
    // Adds createdAt and updatedAt automatically (useful for "booked on ..." and the host dashboard)
    timestamps: true,
  },
);

// Index to make the overlap query fast: it always searches by home + status + dates
bookingSchema.index({ home: 1, status: 1, checkIn: 1, checkOut: 1 });

// Index to make "my bookings" (search by guest) fast
bookingSchema.index({ guest: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
