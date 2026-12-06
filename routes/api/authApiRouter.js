/**
 * Express router for authentication JSON API routes mounted at /api/auth.
 */
const express = require("express");
const authApiController = require("../../controllers/api/authApiController");

const authApiRouter = express.Router();

// Check who is currently logged in (reads from the Express session)
authApiRouter.get("/me", authApiController.getMe);

module.exports = authApiRouter;
