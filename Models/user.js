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
