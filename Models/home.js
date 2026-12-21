const { default: mongoose } = require("mongoose");
const { deletePhoto } = require("../utils/uploadUtil");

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
});

module.exports = mongoose.model("Home", homeSchema);
