const { body } = require("express-validator");
const User = require("../Models/user");

const signupValidation = [
  // First Name
  body("firstName")
    .trim()
    .notEmpty()
    .withMessage("First name is required")
    .isLength({ min: 2 })
    .withMessage("First name must be at least 2 characters long"),

  // Last Name
  body("lastName")
    .trim()
    .notEmpty()
    .withMessage("Last name is required")
    .isLength({ min: 2 })
    .withMessage("Last name must be at least 2 characters long"),

  // Email
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    // TEMP: Disabled email format check and normalizeEmail() so any simple test identifier
    // (e.g. "host1", "guest1") can be registered without being rejected or altered by normalizeEmail().
    // .isEmail()
    // .withMessage("Please enter a valid email address")
    // .normalizeEmail()
    .custom(async (value) => {
      const existingUser = await User.findOne({ email: value });
      if (existingUser) {
        throw new Error("An account with this email already exists");
      }
    }),

  // Password
  body("password")
    .notEmpty()
    .withMessage("Password is required"),
    // TEMP: Disabled password strength rules so short/simple passwords (e.g. "1" or "123")
    // can be used while registering test hosts and guests.
    // .bail() //Stops the chain after the first failure. Without it, an empty password would trigger both messages
    // .matches(/^\S+$/) //"\S means any non-whitespace character. ^...+$ requires the entire string to be made of them, so one space fails it."
    // .withMessage("Password must not contain spaces")
    // .isLength({ min: 8 })
    // .withMessage("Password should be at least 8 characters long")
    // .matches(/[A-Z]/)
    // .withMessage("Password should contain at least one uppercase letter")
    // .matches(/[0-9]/)
    // .withMessage("Password should contain at least one number")
    // .matches(/[!@#$%^&*(),.?":{}|<>]/)
    // .withMessage("Password should contain at least one special character"),

  // Confirm Password
  // TEMP: Disabled confirm-password validation so test accounts can be registered
  // without having to re-type or match the password field.
  // body("confirmPassword")
  //   .notEmpty()
  //   .withMessage("Please confirm your password")
  //   .custom((value, { req }) => {
  //     if (value !== req.body.password) {
  //       throw new Error("Passwords do not match");
  //     }
  //     return true;
  //   }),

  // Role
  body("role")
    .notEmpty()
    .withMessage("Please select a role")
    .isIn(["guest", "host"])
    .withMessage("Role must be either Guest or Host"),

  // Terms & Conditions
  body("terms")
    .notEmpty()
    .withMessage("You must agree to the terms and conditions"),
];

const loginValidation = [
  body("email").trim().notEmpty().withMessage("Email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

module.exports = { signupValidation, loginValidation };
