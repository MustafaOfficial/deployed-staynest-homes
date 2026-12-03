const express = require("express");

const authRouter = express.Router();

const authController = require("../controllers/authController");
const {
  signupValidation,
  loginValidation,
} = require("../validators/authValidator");

authRouter.get("/login", authController.getLogin);
authRouter.post("/login", loginValidation, authController.postLogin);
authRouter.post("/logout", authController.postLogout);

authRouter.get("/signup", authController.getSignup);
authRouter.post("/signup", signupValidation, authController.postSignup);

module.exports = authRouter;
