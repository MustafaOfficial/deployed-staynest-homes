/**
 * JSON API controller for public home browsing endpoints (/api/homes/*).
 *
 * Mirrors the read-only home queries from storeController.js, but returns
 * JSON payloads for the React frontend instead of rendering EJS templates.
 */
const mongoose = require("mongoose");
const Home = require("../../Models/home");

/**
 * GET /api/homes
 * Fetches all home listings from MongoDB and returns them as JSON.
 */
exports.getHomes = async (req, res) => {
  try {
    const homes = await Home.find();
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
    const home = await Home.findById(homeId);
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
