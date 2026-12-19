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

homesApiRouter.get("/photo/:token", homesApiController.photo);
module.exports = homesApiRouter;
