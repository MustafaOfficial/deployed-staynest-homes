/**
 * Express router for host JSON API routes mounted at /api/host.
 * Protected by `isAuth` and `isHost` middleware when mounted in app.js.
 */
const express = require("express");
const hostApiController = require("../../controllers/api/hostApiController");
const isHomeOwner = require("../../middleware/isHomeOwner");
const uploadPhoto = require("../../middleware/uploadPhoto");

const hostApiRouter = express.Router();

// Use the host router's login and role checks before looking up reservations.
hostApiRouter.get("/bookings", hostApiController.getHostBookings);

// List only the logged-in host's own homes for the host dashboard
hostApiRouter.get("/homes", hostApiController.getHostHomes);

// Fetch a single owned home for Edit mode (rejects non-owners with 403)
hostApiRouter.get("/homes/:homeId", isHomeOwner, hostApiController.getHostHomeById);

// Create a new home listing (`uploadPhoto` runs only after `isAuth` + `isHost` pass)
hostApiRouter.post("/homes", uploadPhoto, hostApiController.createHome);

// Update an owned home listing (`isHomeOwner` runs BEFORE `uploadPhoto` so
// unauthorized hosts cannot write uploaded files to disk)
hostApiRouter.put(
  "/homes/:homeId",
  isHomeOwner,
  uploadPhoto,
  hostApiController.updateHome,
);

// Delete an owned home listing (Mongoose hook also removes its photo and cleans up favourites)
hostApiRouter.delete("/homes/:homeId", isHomeOwner, hostApiController.deleteHome);

module.exports = hostApiRouter;
