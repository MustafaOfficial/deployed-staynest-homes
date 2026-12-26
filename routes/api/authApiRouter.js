/**
 * Express router for authentication JSON API routes mounted at /api/auth.
 */
const express = require("express");
const authApiController = require("../../controllers/api/authApiController");
const {
  loginValidation,
  signupValidation,
  updateProfileValidation,
  changePasswordValidation,
} = require("../../validators/authValidator");
const isAuth = require("../../middleware/isAuth");

const authApiRouter = express.Router();

// Check who is currently logged in (reads from the Express session)
authApiRouter.get("/me", authApiController.getMe);

// Log in with JSON credentials (reuses existing express-validator rules)
authApiRouter.post("/login", loginValidation, authApiController.postLogin);

// Log out by destroying the current Express session
authApiRouter.post("/logout", authApiController.postLogout);

// Create a new user account (reuses existing express-validator rules)
authApiRouter.post("/signup", signupValidation, authApiController.postSignup);

// Upgrade the logged-in guest account to a host account (requires an active session)
authApiRouter.patch("/become-host", isAuth, authApiController.patchBecomeHost);

// Update the logged-in user's profile details (firstName, lastName, phone)
authApiRouter.patch(
  "/profile",
  isAuth,
  updateProfileValidation,
  authApiController.patchProfile,
);

// Change the logged-in user's password after verifying their current password
authApiRouter.patch(
  "/password",
  isAuth,
  changePasswordValidation,
  authApiController.patchPassword,
);

module.exports = authApiRouter;
