/**
 * JSON API controller for host-only home management endpoints (/api/host/*).
 *
 * All routes using this controller are protected by both `isAuth` and `isHost`
 * middleware in app.js, so only logged-in hosts can reach these handlers.
 */
const mongoose = require("mongoose");
const Home = require("../../Models/home");
const { deletePhoto } = require("../../utils/uploadUtil");

/**
 * GET /api/host/homes
 * Fetches all homes for the host management dashboard and returns them as JSON.
 */
exports.getHostHomes = async (req, res) => {
  try {
    const homes = await Home.find();
    return res.json({ homes });
  } catch (err) {
    console.error("Error fetching host homes in API:", err);
    return res.status(500).json({
      message: "Failed to fetch host homes. Please try again later.",
    });
  }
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

  const { name, price, location, rating, description } = req.body;
  // Leading "/" ensures image URLs resolve correctly from any client route
  const photoUrl = "/uploads/" + req.file.filename;

  const home = new Home({
    name,
    price,
    location,
    rating,
    photoUrl,
    description,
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
 * Updates an existing home's details and optionally replaces or removes its photo.
 * Takes `homeId` from req.params instead of req.body (REST style).
 */
exports.updateHome = async (req, res) => {
  const { homeId } = req.params;
  const { name, price, location, rating, description, removePhoto } = req.body;

  // Note: `uploadPhoto` (Multer) runs on this route AFTER `isAuth` + `isHost`,
  // but BEFORE this host(admin) controller function executes — so any uploaded photo is
  // already saved to `uploads/` by now. Multer attaches the saved file info to
  // `req.file`, where `req.file.filename` is the generated filename on disk
  // (not `req.file.originalname`). If `homeId` is invalid or not found, we
  // delete that already-saved file so it isn't orphaned in `uploads/`.
  if (!mongoose.isValidObjectId(homeId)) {
    if (req.file) deletePhoto("/uploads/" + req.file.filename);
    return res.status(404).json({ message: "Home not found." });
  }

  try {
    const home = await Home.findById(homeId);
    if (!home) {
      // Clean up newly uploaded file if the target home does not exist
      if (req.file) deletePhoto("/uploads/" + req.file.filename);
      return res.status(404).json({ message: "Home not found." });
    }

    home.name = name;
    home.price = price;
    home.location = location;
    home.rating = rating;
    home.description = description;

    // Photo update logic:
    // 1. If a new file was uploaded, delete the old file and save the new path
    // 2. Else if the host checked "removePhoto", delete the old file and clear photoUrl
    // 3. Otherwise keep the existing photo untouched
    if (req.file) {
      deletePhoto(home.photoUrl);
      home.photoUrl = "/uploads/" + req.file.filename;
    } else if (removePhoto === "on") {
      deletePhoto(home.photoUrl);
      home.photoUrl = "";
    }

    await home.save();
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
 * Deletes a home by its MongoDB _id.
 * Uses `findOneAndDelete` (not `deleteOne`) so the post("findOneAndDelete") hook
 * in Models/home.js automatically deletes its photo file and removes it from all
 * users' `favorites` arrays.
 */
exports.deleteHome = async (req, res) => {
  const { homeId } = req.params;

  // Reject malformed ObjectIds before querying MongoDB
  if (!mongoose.isValidObjectId(homeId)) {
    return res.status(404).json({ message: "Home not found." });
  }

  try {
    const deletedHome = await Home.findOneAndDelete({ _id: homeId });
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
