/**
 * Express router for public homes JSON API routes mounted at /api/homes.
 */
const express = require("express");
const homesApiController = require("../../controllers/api/homesApiController");

const homesApiRouter = express.Router();

// List all available homes
homesApiRouter.get("/", homesApiController.getHomes);

// Fetch details for a single home by its MongoDB _id
homesApiRouter.get("/:homeId", homesApiController.getHomeById);

// Public list of already-booked date ranges for one home (used by the Reserve page)
homesApiRouter.get("/:homeId/booked-dates", homesApiController.getBookedDates);

module.exports = homesApiRouter;
