const { default: mongoose } = require("mongoose");
const { deletePhoto } = require("../utils/uploadUtil");
// Booking model, used by the delete hook below to remove a deleted home's bookings
const Booking = require("./booking");

const homeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  // Store nightly price as a validated positive whole number so MongoDB sorting,
  // price filtering, and booking total calculations work reliably without bad strings.
  price: {
    type: Number,
    required: [true, "Price is required"],
    min: [1, "Price must be at least 1"],
    validate: {
      // Reject decimals (e.g. 12.5) and NaN/Infinity; only whole numbers pass
      validator: Number.isInteger,
      message: "Price must be a whole number",
    },
  },
  location: { type: String, required: true },
  // Store maximum guest capacity as a required positive whole number (same rules as price)
  // so every listing clearly communicates how many guests it can host and stays ready for guest filtering.
  capacity: {
    type: Number,
    required: [true, "Capacity is required"],
    min: [1, "Capacity must be at least 1"],
    validate: {
      // Reject decimals (e.g. 2.5) and NaN/Infinity; guest count must be a whole number
      validator: Number.isInteger,
      message: "Capacity must be a whole number",
    },
  },
  rating: Number,
  photoUrl: String,
  description: String,
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
});

//hook
homeSchema.post("findOneAndDelete", async function (deletedHome) {
  console.log("findOneAndDelete is called from the homeShema.post");

  if (!deletedHome) return;

  // remove the image file whenever a home is deleted
  deletePhoto(deletedHome.photoUrl);

  //remove deleted home from favorites of all users
  await mongoose
    .model("User")
    .updateMany(
      { favorites: deletedHome._id },
      { $pull: { favorites: deletedHome._id } },
    );

  // Remove every booking (confirmed or cancelled) for the deleted home.
  // Without this, those bookings would point to a home that no longer exists,
  // and populate("home") on the Bookings pages would return null for them.
  await Booking.deleteMany({ home: deletedHome._id });
});

module.exports = mongoose.model("Home", homeSchema);
