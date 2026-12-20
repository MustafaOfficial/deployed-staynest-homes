/**
 * Middleware to verify that the logged-in host owns the requested home
 * (`req.params.homeId`) on `/api/host/homes/:homeId` routes.
 *
 * Expects `isAuth` and `isHost` to run before it (mounted in app.js), and runs
 * BEFORE `uploadPhoto` on PUT requests so unauthorized hosts are blocked before
 * Multer writes any uploaded image to disk.
 *
 * When ownership passes, attaches the loaded Mongoose document to `req.home`
 * so the downstream controller handler can use it without querying MongoDB again.
 */
const mongoose = require("mongoose");
const Home = require("../Models/home");

const isHomeOwner = async (req, res, next) => {
  const { homeId } = req.params;

  // Reject malformed MongoDB ObjectIds early instead of triggering a CastError
  // Note: see "What mongoose.isValidObjectId(homeId) Checks" in ../NOTES.md:861
  if (!mongoose.isValidObjectId(homeId)) {
    return res.status(404).json({ message: "Home not found." });
  }

  try {
    const home = await Home.findById(homeId);
    if (!home) {
      return res.status(404).json({ message: "Home not found." });
    }

    // Compare the home's stored ObjectId (`home.host`) against the logged-in
    // host's string ID from the session. Legacy homes with no `host` are also
    // blocked until assigned an owner via scripts/backfillHomeOwners.js.
    const loggedInHostId = String(req.session?.user?._id || "");
    if (!home.host || home.host.toString() !== loggedInHostId) {
      return res.status(403).json({
        message: "You cannot edit another host's home.",
      });
    }

    // Ownership verified — pass the loaded home document to the route handler
    req.home = home;
    next();
  } catch (err) {
    console.error("Error verifying home ownership:", err);
    return res.status(500).json({
      message: "Failed to verify home ownership. Please try again later.",
    });
  }
};

module.exports = isHomeOwner;
