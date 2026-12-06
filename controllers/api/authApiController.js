/**
 * JSON API controller for authentication endpoints (/api/auth/*).
 *
 * Unlike the old EJS authController (which rendered views and redirected),
 * these handlers return JSON responses for the React frontend.
 */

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
