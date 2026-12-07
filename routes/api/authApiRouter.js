/**
 * Express router for authentication JSON API routes mounted at /api/auth.
 */
const express = require("express");
const authApiController = require("../../controllers/api/authApiController");
const {
  loginValidation,
  signupValidation,
} = require("../../validators/authValidator");

const authApiRouter = express.Router();

// Check who is currently logged in (reads from the Express session)
authApiRouter.get("/me", authApiController.getMe);

// Log in with JSON credentials (reuses existing express-validator rules)
authApiRouter.post("/login", loginValidation, authApiController.postLogin);

// Log out by destroying the current Express session
authApiRouter.post("/logout", authApiController.postLogout);

// Create a new user account (reuses existing express-validator rules)
authApiRouter.post("/signup", signupValidation, authApiController.postSignup);

module.exports = authApiRouter;
