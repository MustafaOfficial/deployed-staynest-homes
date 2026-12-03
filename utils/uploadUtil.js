const fs = require("fs");
const path = require("path");
const rootPath = require("./rootPathUtil");

// Deletes an uploaded image from the uploads folder on replace or delete button
const deletePhoto = (photoUrl) => {
  // only touch our own uploads, never external URLs or blank values
  if (!photoUrl || !photoUrl.startsWith("/uploads/")) return;
  fs.unlink(path.join(rootPath, photoUrl), (err) => {
    if (err) console.log("Could not delete old photo:", err.message);
  });
};

// ADDED (optional): moved here from app.js, since it names uploaded files
const randomString = (length) => {
  const characters = "abcdefghijklmnopqrstuvwxyz";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
};

// CHANGED: export an object so one file can hold several functions
module.exports = { deletePhoto, randomString };
