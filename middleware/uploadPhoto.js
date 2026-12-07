/**
 * Route-specific Multer middleware for handling a single home photo upload
 * (form field name: "photoUrl").
 *
 * Keeping this as a route-level middleware instead of running Multer globally
 * in app.js ensures that authentication/role guards (`isAuth`, `isHost`) run
 * FIRST — so unauthenticated or non-host requests are rejected before Multer
 * ever parses multipart data or writes a file to `uploads/`.
 */
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const rootPath = require("../utils/rootPathUtil");
const { randomString } = require("../utils/uploadUtil");

// Ensure the uploads directory exists before Multer tries to write into it
const uploadDir = path.join(rootPath, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Configure where uploaded files are saved and how they are named on disk
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    // Reject non-image MIME types with an error (handled by the Express error middleware)
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only images are allowed"));
    }

    // Prefix the original filename with a 10-letter random string to avoid name collisions.
    // Multer saves the file under this generated name and exposes it on `req.file.filename`.
    cb(null, randomString(10) + "-" + file.originalname);
  },
});

// Only accept JPEG and PNG images; unsupported image formats (e.g. GIF/WebP)
// are skipped cleanly (`req.file` stays undefined so the controller can return 400)
function fileFilter(req, file, cb) {
  if (["image/jpeg", "image/jpg", "image/png"].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(null, false);
  }
}

// Export the configured single-file upload middleware (max 5 MB, field "photoUrl")
const uploadPhoto = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).single("photoUrl");

module.exports = uploadPhoto;
