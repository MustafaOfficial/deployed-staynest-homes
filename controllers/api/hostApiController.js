/**
 * JSON API controller for host-only home management endpoints (/api/host/*).
 *
 * All routes using this controller are protected by both `isAuth` and `isHost`
 * middleware in app.js, so only logged-in hosts can reach these handlers.
 */
const Home = require("../../Models/home");
const Booking = require("../../Models/booking");
const { deletePhoto } = require("../../utils/uploadUtil");

// GET /api/host/bookings returns the reservation history for this host's homes.
exports.getHostBookings = async (req, res) => {
  try {
    // Find all homes owned by the logged-in host.
    // Retrieve only their IDs because that's all we need.
    const homes = await Home.find({
      host: req.session.user._id
    }).select("_id");

    // Extract the IDs into an array for the $in operator.
    const homeIds = homes.map(home => home._id);

    // Include confirmed and cancelled stays, ordered by arrival date.
    // Select the listing details plus the guest's name and contact info (email, phone)
    // so the host can contact guests who booked their homes (never expose password).
    const bookings = await Booking.find({ home: { $in: homeIds } })
      .populate("home", "name location photoUrl")
      .populate("guest", "firstName lastName email phone")
      .sort({ checkIn: 1 });

    return res.json({ bookings });
  } catch (err) {
    // Keep database details in the server logs and return a generic message.
    console.error("Error fetching host bookings:", err);
    return res.status(500).json({ message: "Failed to fetch host bookings." });
  }
};

/**
 * Parses a numeric value from req.body (which arrives as a string in multipart/form-data)
 * and ensures it is a positive whole number >= 1. Used for both `price` and `capacity`.
 * Returns the parsed integer, or null if missing/invalid.
 */
function parsePositiveInteger(rawValue) {
  // Reject missing or blank values explicitly before Number() coercion (Number("") is 0)
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
    return null;
  }

  const parsed = Number(rawValue);

  // Number.isInteger rejects NaN, Infinity, and decimals (e.g. 12.5)
  if (!Number.isInteger(parsed) || parsed < 1) {
    return null;
  }

  return parsed;
}

/**
 * GET /api/host/homes
 * Fetches only the homes owned by the logged-in host for the host dashboard.
 * Public `/api/homes` stays unfiltered so `/home` still shows all listings.
 */
exports.getHostHomes = async (req, res) => {
  try {
    // Filter by the authenticated host's session _id so each host only sees their own homes,
    // and populate only the host's public name fields so HomeCard displays "Hosted by First Last".
    const homes = await Home.find({ host: req.session.user._id }).populate(
      "host",
      "firstName lastName",
    );
    return res.json({ homes });
  } catch (err) {
    console.error("Error fetching host homes in API:", err);
    return res.status(500).json({
      message: "Failed to fetch host homes. Please try again later.",
    });
  }
};

/**
 * GET /api/host/homes/:homeId
 * Returns a single owned home for Edit mode (`/host/edit-home/:homeId`).
 * Ownership is already verified by `isHomeOwner`, which attaches `req.home`.
 */
exports.getHostHomeById = (req, res) => {
  return res.json({ home: req.home });
};

/**
 * POST /api/host/homes
 * Creates a new home listing from a multipart/form-data request.
 * The route-specific `uploadPhoto` middleware (in hostApiRouter.js) runs after
 * `isAuth` + `isHost` and puts the uploaded `photoUrl` file on `req.file`.
 */
exports.createHome = async (req, res) => {
  // Require a photo upload when creating a new home
  if (!req.file) {
    return res.status(400).json({
      message: "Photo is required. Please upload a PNG or JPG image.",
    });
  }

  const { name, price, location, capacity, rating, description } = req.body;
  // Leading "/" ensures image URLs resolve correctly from any client route
  const photoUrl = "/uploads/" + req.file.filename;

  // Validate price before saving; delete the already-uploaded photo if price is invalid
  const parsedPrice = parsePositiveInteger(price);
  if (parsedPrice === null) {
    deletePhoto(photoUrl);
    return res.status(422).json({
      message: "Price must be a whole number of at least 1.",
    });
  }

  // Validate guest capacity before saving; delete the already-uploaded photo if invalid
  const parsedCapacity = parsePositiveInteger(capacity);
  if (parsedCapacity === null) {
    deletePhoto(photoUrl);
    return res.status(422).json({
      message: "Capacity must be a whole number of at least 1.",
    });
  }

  const home = new Home({
    name,
    price: parsedPrice,
    location,
    capacity: parsedCapacity,
    rating,
    photoUrl,
    description,
    // Assign ownership from the authenticated session (never trust a host ID from req.body)
    host: req.session.user._id,
  });

  try {
    await home.save();
    return res.status(201).json({ home });
  } catch (err) {
    // Clean up the uploaded file from disk if saving to MongoDB fails
    deletePhoto(photoUrl);
    console.error("Error creating home in API:", err);

    if (err.name === "ValidationError") {
      return res.status(422).json({
        message: "Please fill in all required home fields with valid values.",
      });
    }

    return res.status(500).json({
      message: "Failed to create home. Please try again later.",
    });
  }
};

/**
 * PUT /api/host/homes/:homeId
 * Updates an owned home's details and optionally replaces or removes its photo.
 * `isHomeOwner` runs BEFORE `uploadPhoto` on this route, so by the time we get
 * here the home is already loaded on `req.home` and verified to belong to this host.
 */
exports.updateHome = async (req, res) => {
  const { name, price, location, capacity, rating, description, removePhoto } = req.body;
  const home = req.home;
  // Remember the old photo path so we only delete it after MongoDB saves successfully
  const previousPhotoUrl = home.photoUrl;
  const shouldDeletePreviousPhoto = Boolean(req.file) || removePhoto === "on";

  // Validate price before mutating or saving; clean up any newly uploaded file on failure
  const parsedPrice = parsePositiveInteger(price);
  if (parsedPrice === null) {
    if (req.file) deletePhoto("/uploads/" + req.file.filename);
    return res.status(422).json({
      message: "Price must be a whole number of at least 1.",
    });
  }

  // Validate guest capacity before mutating or saving; clean up any newly uploaded file on failure
  const parsedCapacity = parsePositiveInteger(capacity);
  if (parsedCapacity === null) {
    if (req.file) deletePhoto("/uploads/" + req.file.filename);
    return res.status(422).json({
      message: "Capacity must be a whole number of at least 1.",
    });
  }

  try {
    home.name = name;
    home.price = parsedPrice;
    home.location = location;
    home.capacity = parsedCapacity;
    home.rating = rating;
    home.description = description;

    // Photo update logic:
    // 1. If a new file was uploaded, point photoUrl to the new upload
    // 2. Else if the host checked "removePhoto", clear photoUrl
    // 3. Otherwise keep the existing photo untouched
    if (req.file) {
      home.photoUrl = "/uploads/" + req.file.filename;
    } else if (removePhoto === "on") {
      home.photoUrl = "";
    }

    await home.save();

    // Remove the replaced/deleted photo from disk only after the DB update succeeds
    if (shouldDeletePreviousPhoto) {
      deletePhoto(previousPhotoUrl);
    }

    return res.json({ home });
  } catch (err) {
    // Clean up newly uploaded file if saving the update fails
    if (req.file) deletePhoto("/uploads/" + req.file.filename);
    console.error("Error updating home in API:", err);

    if (err.name === "ValidationError") {
      return res.status(422).json({
        message: "Please fill in all required home fields with valid values.",
      });
    }

    return res.status(500).json({
      message: "Failed to update home. Please try again later.",
    });
  }
};

/**
 * DELETE /api/host/homes/:homeId
 * Deletes an owned home by its MongoDB _id.
 * `isHomeOwner` already verified ownership; we also include `host` in the query
 * as defense-in-depth. Uses `findOneAndDelete` (not `deleteOne`) so the
 * post("findOneAndDelete") hook in Models/home.js automatically deletes its
 * photo file and removes it from all users' `favorites` arrays.
 */
exports.deleteHome = async (req, res) => {
  try {
    const deletedHome = await Home.findOneAndDelete({
      _id: req.home._id,
      host: req.session.user._id,
    });
    if (!deletedHome) {
      return res.status(404).json({ message: "Home not found." });
    }

    return res.json({ message: "Home deleted successfully." });
  } catch (err) {
    console.error("Error deleting home in API:", err);
    return res.status(500).json({
      message: "Failed to delete home. Please try again later.",
    });
  }
};
