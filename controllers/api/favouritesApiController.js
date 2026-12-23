/**
 * JSON API controller for a logged-in user's favourite homes (/api/favourites/*).
 *
 * All routes using this controller are protected by the isAuth middleware,
 * so req.session.user._id is guaranteed to exist.
 */
const mongoose = require("mongoose");
const User = require("../../Models/user");

/**
 * GET /api/favourites
 * Loads the logged-in user from MongoDB, populates their `favorites` array
 * with full Home documents, and returns them as `{ homes }`.
 */
exports.getFavourites = async (req, res) => {
  try {
    // Populate turns each saved Home ObjectId in user.favorites into the full Home document,
    // and the nested populate loads only the host's public name fields for HomeCard.
    const user = await User.findById(req.session.user._id).populate({
      path: "favorites",
      populate: { path: "host", select: "firstName lastName" },
    });
    const homes = user && user.favorites ? user.favorites : [];

    return res.json({ homes });
  } catch (err) {
    console.error("Error fetching favourites in API:", err);
    return res.status(500).json({
      message: "Failed to fetch favourites. Please try again later.",
    });
  }
};

/**
 * POST /api/favourites
 * Adds a home ID to the logged-in user's `favorites` array in MongoDB.
 * Uses $addToSet so adding the same home twice won't create duplicates.
 */
exports.addFavourite = async (req, res) => {
  const { homeId } = req.body;

  // Reject missing or malformed MongoDB ObjectIds before hitting the database
  if (!mongoose.isValidObjectId(homeId)) {
    return res.status(400).json({ message: "Invalid home ID." });
  }

  try {
    // $addToSet inserts homeId only if it is not already in the favorites array
    await User.findByIdAndUpdate(req.session.user._id, {
      $addToSet: { favorites: homeId },
    });

    return res.json({ message: "Added to favourites." });
  } catch (err) {
    console.error("Error adding favourite in API:", err);
    return res.status(500).json({
      message: "Failed to add home to favourites. Please try again later.",
    });
  }
};

/**
 * DELETE /api/favourites/:homeId
 * Removes a home ID from the logged-in user's `favorites` array using $pull.
 */
exports.removeFavourite = async (req, res) => {
  const { homeId } = req.params;

  // Reject malformed MongoDB ObjectIds cleanly before querying
  if (!mongoose.isValidObjectId(homeId)) {
    return res.status(400).json({ message: "Invalid home ID." });
  }

  try {
    // $pull removes every matching homeId entry from the user's favorites array
    await User.findByIdAndUpdate(req.session.user._id, {
      $pull: { favorites: homeId },
    });

    return res.json({ message: "Removed from favourites." });
  } catch (err) {
    console.error("Error removing favourite in API:", err);
    return res.status(500).json({
      message: "Failed to remove home from favourites. Please try again later.",
    });
  }
};
