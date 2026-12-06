/**
 * Middleware to restrict API routes to users with the "host" role.
 *
 * Expects `isAuth` to run before it (or at least a populated session),
 * and responds with HTTP 403 Forbidden JSON if the user is not a host.
 */
const isHost = (req, res, next) => {
  // Verify the logged-in user has the "host" role
  if (req.session?.user?.role !== "host") {
    return res.status(403).json({
      message: "Forbidden. Host access is required.",
    });
  }

  // User is a host; allow the request to continue
  next();
};

module.exports = isHost;
