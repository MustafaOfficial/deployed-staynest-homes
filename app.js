require("dotenv").config();

//core Modules
const fs = require("fs");
const path = require("path");
// const cookieParser = require("cookie-parser");

//External modules
const express = require("express");
const session = require("express-session");
const MongoDBStore = require("connect-mongodb-session")(session);
const multer = require("multer");

//local Modules
const storeRouter = require("./routes/storeRouter");
const hostRouter = require("./routes/hostRouter");
const notFoundRouter = require("./routes/notFoundRouter");
const rootPath = require("./utils/rootPathUtil");
const authRouter = require("./routes/authRouter");
// JSON API routers & middleware (mounted under /api/* alongside the old EJS routes)
const isAuth = require("./middleware/isAuth");
const isHost = require("./middleware/isHost");
const authApiRouter = require("./routes/api/authApiRouter");
const homesApiRouter = require("./routes/api/homesApiRouter");
const favouritesApiRouter = require("./routes/api/favouritesApiRouter");
const hostApiRouter = require("./routes/api/hostApiRouter");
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

app.set("view engine", "ejs");
app.set("views", "views");

const uploadDir = path.join(rootPath, "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

app.use(express.static(path.join(rootPath, "public")));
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

app.use((req, res, next) => {
  res.locals.isLoggedIn = req.session.isLoggedIn || false;
  res.locals.role = req.session.user?.role;
  next();
});

const publicPaths = ["/", "/home", "/login", "/signup"];

app.use((req, res, next) => {
  // Let all /api requests bypass this old EJS redirect guard.
  // Redirecting to /login is meant for browser page loads, not fetch() calls;
  // API routes will handle authentication themselves by returning JSON 401/403 errors.
  if (req.path.startsWith("/api")) {
    return next();
  }

  const isPublic = publicPaths.some(
    (p) => req.path === p || (p !== "/" && req.path.startsWith(p + "/")),
  );

  if (req.session.isLoggedIn || isPublic) {
    next();
  } else {
    res.redirect("/login");
  }
});

const requireHost = (req, res, next) => {
  if (req.session.user?.role !== "host") {
    return res
      .status(403)
      .send(
        "<h1>403 - Forbidden</h1><p>Host access is required.</p><a href='/home'>Go Home</a>",
      );
  }
  next();
};

// JSON API routes (mounted before the old EJS routers and 404 handler)
app.use("/api/auth", authApiRouter);
app.use("/api/homes", homesApiRouter);
// Require login (returns JSON 401 if logged out) before accessing favourites
app.use("/api/favourites", isAuth, favouritesApiRouter);
// Require login + host role (401 if logged out, 403 if guest) for host routes
app.use("/api/host", isAuth, isHost, hostApiRouter);
// Catch-all for unknown /api/* paths so they return JSON 404 instead of the EJS 404 page
app.use("/api", (req, res) => {
  return res.status(404).json({ message: "API route not found" });
});

app.use(storeRouter);
app.use("/host", requireHost, hostRouter);
app.use(authRouter);
app.use(notFoundRouter);

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);

  if (res.headersSent) {
    return next(err);
  }

  // Return JSON errors for /api/* routes (e.g. multer upload errors or unexpected crashes)
  if (req.path.startsWith("/api")) {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Uploaded file is too large. Maximum allowed size is 5MB."
          : err.message;
      return res.status(400).json({ message });
    }

    if (err.message === "Only images are allowed") {
      return res.status(400).json({ message: err.message });
    }

    return res.status(err.status || 500).json({
      message: isProduction
        ? "Something went wrong. Please try again later."
        : err.message || "Internal server error",
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file is too large. Maximum allowed size is 5MB."
        : err.message;
    return res
      .status(400)
      .send(
        `<h1>Upload Error</h1><p>${message}</p><a href="javascript:history.back()">Go Back</a>`,
      );
  }

  if (err.message === "Only images are allowed") {
    return res
      .status(400)
      .send(
        `<h1>Upload Error</h1><p>${err.message}</p><a href="javascript:history.back()">Go Back</a>`,
      );
  }

  res
    .status(err.status || 500)
    .send(
      isProduction
        ? "<h1>Something went wrong</h1><p>Please try again later.</p><a href='/home'>Go Home</a>"
        : `<h1>Server Error</h1><p>${err.message}</p><a href='/home'>Go Home</a>`,
    );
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
