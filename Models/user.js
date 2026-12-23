const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
  },
  lastName: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true, // Strip leading/trailing whitespace at the database layer as a safety net
    lowercase: true,
  },
  // Stored as a String (not Number) so leading zeros (e.g. "03001234567") are preserved.
  // Required and restricted to 10-15 digits so hosts and guests have a valid number to call.
  phone: {
    type: String,
    required: [true, "Phone number is required"],
    trim: true, // Strip accidental leading/trailing spaces before regex validation
    match: [/^\d{10,15}$/, "Phone number must be 10 to 15 digits"],
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["guest", "host"],
    default: "guest",
  },
  // ref must be the model name "Home". "home" does not match mongoose.model("Home").
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Home" }],
});

const User = mongoose.model("User", userSchema);

module.exports = User;
