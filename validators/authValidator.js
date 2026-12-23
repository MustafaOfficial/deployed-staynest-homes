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
    .toLowerCase()
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Please enter a valid email address")
    .custom(async (value) => {
      const existingUser = await User.findOne({ email: value });
      if (existingUser) {
        throw new Error("An account with this email already exists");
      }
    }),

  // Phone Number: digits only (10-15 digits) so hosts and guests can contact each other
  body("phone")
    .trim() // Remove accidental leading/trailing whitespace before checking digits
    .notEmpty()
    .withMessage("Phone number is required")
    .bail() // Stop here if empty so the regex error does not also appear
    .matches(/^\d{10,15}$/)
    .withMessage("Phone number must be 10 to 15 digits (numbers only)"),

  // Password
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .bail() //Stops the chain after the first failure. Without it, an empty password would trigger both messages
    // .matches(/^\S+$/) //"\S means any non-whitespace character. ^...+$ requires the entire string to be made of them, so one space fails it."
    // .withMessage("Password must not contain spaces")
    .isLength({ min: 5 }),
  // .withMessage("Password should be at least 8 characters long")
  // .matches(/[A-Z]/)
  // .withMessage("Password should contain at least one uppercase letter")
  // .matches(/[0-9]/)
  // .withMessage("Password should contain at least one number")
  // .matches(/[!@#$%^&*(),.?":{}|<>]/)
  // .withMessage("Password should contain at least one special character"),

  // Confirm Password
  body("confirmPassword")
    .notEmpty()
    .withMessage("Please confirm your password")
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),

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
  body("email")
    .trim()
    // .toLowerCase()
    .notEmpty()
    .withMessage("Email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

module.exports = { signupValidation, loginValidation };
