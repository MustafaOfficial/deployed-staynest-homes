/**
 * Middleware to protect API routes that require a logged-in user.
 *
 * Unlike the old EJS guard (which redirected to /login), API routes are
 * called by React via fetch(), so we respond with HTTP 401 and JSON instead.
 */
const isAuth = (req, res, next) => {
  // Check both the session flag and user object to be sure a valid session exists
  if (!req.session?.isLoggedIn || !req.session?.user) {
    return res.status(401).json({
      message: "Unauthorized. Please log in.",
    });
  }

  // User is authenticated; allow the request to continue to the route handler
  next();
};

module.exports = isAuth;
