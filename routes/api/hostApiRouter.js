/**
 * Express router for host JSON API routes mounted at /api/host.
 * Protected by `isAuth` and `isHost` middleware when mounted in app.js.
 */
const express = require("express");
const hostApiController = require("../../controllers/api/hostApiController");
const uploadPhoto = require("../../middleware/uploadPhoto");

const hostApiRouter = express.Router();

// List all homes for the host dashboard
hostApiRouter.get("/homes", hostApiController.getHostHomes);

// Create a new home listing (`uploadPhoto` runs only after `isAuth` + `isHost` pass)
hostApiRouter.post("/homes", uploadPhoto, hostApiController.createHome);

// Update an existing home listing (`uploadPhoto` parses optional new `photoUrl` file + form fields)
hostApiRouter.put("/homes/:homeId", uploadPhoto, hostApiController.updateHome);

// Delete a home listing (Mongoose hook also removes its photo and cleans up favourites)
hostApiRouter.delete("/homes/:homeId", hostApiController.deleteHome);

hostApiRouter.get("/homes/:homeId", hostApiController.editDetails);
hostApiRouter.param("homeId", (req, res, next, id) =>
  /^[a-f0-9]{24}$/i.test(id)
    ? next()
    : res.status(404).json({ message: "Listing unavailable." }),
);
module.exports = hostApiRouter;
