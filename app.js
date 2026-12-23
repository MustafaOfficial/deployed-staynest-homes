require("dotenv").config();

//core Modules
const fs = require("fs");
const path = require("path");
// const cookieParser = require("cookie-parser");

//External modules
const express = require("express");
// Helmet sets browser security headers on Express responses.
const helmet = require("helmet");
const session = require("express-session");
const MongoDBStore = require("connect-mongodb-session")(session);
const multer = require("multer");

//local Modules
const rootPath = require("./utils/rootPathUtil");
// JSON API routers & middleware (mounted under /api/*)
const isAuth = require("./middleware/isAuth");
const isHost = require("./middleware/isHost");
const authApiRouter = require("./routes/api/authApiRouter");
const homesApiRouter = require("./routes/api/homesApiRouter");
const favouritesApiRouter = require("./routes/api/favouritesApiRouter");
const hostApiRouter = require("./routes/api/hostApiRouter");
// Bookings API: create, list and cancel the logged-in user's reservations
const bookingsApiRouter = require("./routes/api/bookingsApiRouter");
const { default: mongoose } = require("mongoose");

const MONGO_URL = process.env.MONGO_URL;
const SESSION_SECRET = process.env.SESSION_SECRET;
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === "production";

if (!MONGO_URL) {
  throw new Error("MONGO_URL environment variable is required");
}
if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET environment variable is required");
}

const app = express();
app.set("trust proxy", 1);

// Apply headers before static files so the React document also receives the policy.
// Note: see "Step 1 — Understanding HTTP Headers" in ./NOTES.md:1
app.use(
  // Note: see "Step 2 — What is Helmet?" in ./NOTES.md:131
  helmet({
    // Control which resources the browser can load
    // Note: see "Step 3 — Understanding Security Attacks" in ./NOTES.md:307
    contentSecurityPolicy: {
      // Note: see "Step 4 — Understanding your Helmet configuration" in ./NOTES.md:486
      directives: {
        // Keep local uploads and inline images, plus the React fallback photos. // Allow our own images, embedded images and Unsplash
        imgSrc: ["'self'", "data:", "https://images.unsplash.com"],
        // Upgrade HTTP requests to HTTPS in production
        // Local development uses HTTP, so avoid forcing localhost requests to HTTPS.
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
    // Only remember HTTPS enforcement for production deployments.
    strictTransportSecurity: isProduction,
  }),
);

const uploadDir = path.join(rootPath, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

app.use("/uploads", express.static(uploadDir));
// Serve the built React frontend (client/dist: index.html, JS/CSS bundles, favicon).
// Mounted before session/auth middleware so static assets load even when logged out.
app.use(express.static(path.join(rootPath, "client", "dist")));

// app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Note: Multer file-upload handling lives in `middleware/uploadPhoto.js` and is
// attached only to the host create/edit routes (after auth & host-role checks)
// instead of running globally on every request.

const store = new MongoDBStore({
  uri: MONGO_URL,
  collection: "sessions",
});

store.on("error", (error) => {
  console.error("Session store error:", error);
});

// Answer Chrome DevTools' automatic request with "204 No Content" so it never reaches the logger
app.use("/.well-known", (req, res) => res.sendStatus(204));

if (!isProduction) {
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: store,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

// JSON API routes
app.use("/api/auth", authApiRouter);
app.use("/api/homes", homesApiRouter);
// Require login (returns JSON 401 if logged out) before accessing favourites
app.use("/api/favourites", isAuth, favouritesApiRouter);
// Require login (returns JSON 401 if logged out) before creating, listing or cancelling bookings
app.use("/api/bookings", isAuth, bookingsApiRouter);
// Require login + host role (401 if logged out, 403 if guest) for host routes
app.use("/api/host", isAuth, isHost, hostApiRouter);
// Catch-all for unknown /api/* paths so they return JSON 404 instead of index.html
app.use("/api", (req, res) => {
  return res.status(404).json({ message: "API route not found" });
});

// SPA fallback: send React's index.html for any remaining GET request
// (e.g. direct navigation or refresh on /home/123, /login, or an unknown URL)
// so React Router can render the matching page or NotFoundPage.
app.use((req, res) => {
  if (req.method === "GET") {
    return res.sendFile(path.join(rootPath, "client", "dist", "index.html"));
  }
  return res.status(404).json({ message: "Route not found" });
});

// Global JSON error handler (catches multer upload errors and unexpected server errors)
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);

  if (res.headersSent) {
    return next(err);
  }

  // Return a 400 JSON error if multer rejected the upload (e.g. file exceeds 5MB)
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file is too large. Maximum allowed size is 5MB."
        : err.message;
    return res.status(400).json({ message });
  }

  // Return a 400 JSON error when our custom fileFilter rejects non-image uploads
  if (err.message === "Only images are allowed") {
    return res.status(400).json({ message: err.message });
  }

  // Hide internal error details in production; surface err.message during development
  return res.status(err.status || 500).json({
    message: isProduction
      ? "Something went wrong. Please try again later."
      : err.message || "Internal server error",
  });
});

mongoose
  .connect(MONGO_URL)
  .then(() => {
    console.log("Connected to MongoDB via Mongoose");
    app.listen(PORT, () => {
      console.log(`Server is listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
