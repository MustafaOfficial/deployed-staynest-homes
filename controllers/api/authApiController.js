/**
 * JSON API controller for authentication endpoints (/api/auth/*).
 *
 * Unlike the old EJS authController (which rendered views and redirected),
 * these handlers return JSON responses for the React frontend.
 */
const bcrypt = require("bcryptjs");
const { validationResult } = require("express-validator");
const User = require("../../Models/user");

/**
 * GET /api/auth/me
 * Returns the current session's authentication state so the React app
 * knows who is logged in when the page loads or refreshes.
 */
exports.getMe = (req, res) => {
  // Read session values set during login (fallback to logged-out defaults)
  const isLoggedIn = Boolean(req.session?.isLoggedIn && req.session?.user);
  const user = isLoggedIn ? req.session.user : null;

  return res.json({
    isLoggedIn,
    user,
  });
};

/**
 * POST /api/auth/login
 * Validates credentials, verifies the password hash with bcrypt, regenerates
 * the Express session to prevent session fixation, and returns the logged-in
 * user object as JSON.
 */
exports.postLogin = async (req, res) => {
  // Check results from the reused loginValidation middleware
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(422)
      .json({ errors: errors.array().map(({ path, msg }) => ({ path, msg })) });
  }

  try {
    // Look up the user by email
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      // Return a generic message so we don't reveal whether an email is registered
      return res.status(401).json({
        errors: [{ msg: "Invalid email or password" }],
      });
    }

    // Compare the plain-text password against the bcrypt hash stored in MongoDB
    const isPasswordCorrect = await bcrypt.compare(
      req.body.password,
      user.password,
    );
    if (!isPasswordCorrect) {
      return res.status(401).json({
        errors: [{ msg: "Invalid email or password" }],
      });
    }

    // Regenerate the session ID on login to prevent session fixation attacks
    req.session.regenerate((err) => {
      if (err) {
        console.error("Session regenerate error during API login:", err);
        return res.status(500).json({
          errors: [
            { msg: "Something went wrong on the server. Please try again." },
          ],
        });
      }

      req.session.isLoggedIn = true;
      // Store plain JSON-safe fields (string _id) to avoid BSON issues in connect-mongodb-session
      req.session.user = {
        _id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      };

      // Explicitly save the session to MongoDB before sending the response so the
      // next API call from React is guaranteed to see the logged-in session
      req.session.save((saveErr) => {
        if (saveErr) {
          console.error("Session save error during API login:", saveErr);
          return res.status(500).json({
            errors: [
              { msg: "Something went wrong on the server. Please try again." },
            ],
          });
        }

        return res.json({ user: req.session.user });
      });
    });
  } catch (err) {
    console.error("Server error during API login:", err);
    return res.status(500).json({
      errors: [
        { msg: "Something went wrong on the server. Please try again." },
      ],
    });
  }
};

/**
 * POST /api/auth/logout
 * Destroys the current Express session in MongoDB, clears the session cookie,
 * and returns a JSON confirmation message.
 */
exports.postLogout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Session destroy error during API logout:", err);
      return res.status(500).json({
        message: "Could not log out. Please try again.",
      });
    }

    // Clear the default express-session cookie so the browser drops the old session ID
    res.clearCookie("connect.sid");
    return res.json({ message: "Logged out" });
  });
};

/**
 * POST /api/auth/signup
 * Validates registration input (using the shared signupValidation rules),
 * hashes the password with bcrypt, saves the new User in MongoDB, and
 * responds with 201 JSON so the React frontend can redirect to /login.
 */
exports.postSignup = async (req, res) => {
  // Check results from the reused signupValidation middleware
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(422)
      .json({ errors: errors.array().map(({ path, msg }) => ({ path, msg })) });
  }

  try {
    // Hash the password with 12 salt rounds (never store plain-text passwords)
    const hashedPassword = await bcrypt.hash(req.body.password, 12);

    // Create and save the new user document (email was already normalized by signupValidation)
    const user = new User({
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      email: req.body.email,
      password: hashedPassword,
      role: req.body.role,
    });

    await user.save();

    return res.status(201).json({
      message: "Account created successfully. Please log in.",
    });
  } catch (err) {
    if (err.code === 11000)
      return res
        .status(409)
        .json({
          errors: [
            { path: "email", msg: "An account with this email already exists" },
          ],
        });
    console.error("Server error during API signup:", err);
    return res.status(500).json({
      message:
        "Error while contacting or saving to the server. Please try again.",
    });
  }
};
