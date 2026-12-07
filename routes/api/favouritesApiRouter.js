/**
 * Express router for favourites JSON API routes mounted at /api/favourites.
 * Protected by the isAuth middleware when mounted in app.js.
 */
const express = require("express");
const favouritesApiController = require("../../controllers/api/favouritesApiController");

const favouritesApiRouter = express.Router();

// Get the logged-in user's list of favourite homes
favouritesApiRouter.get("/", favouritesApiController.getFavourites);

// Add a home to the logged-in user's favourites
favouritesApiRouter.post("/", favouritesApiController.addFavourite);

// Remove a home from the logged-in user's favourites
favouritesApiRouter.delete("/:homeId", favouritesApiController.removeFavourite);

module.exports = favouritesApiRouter;
