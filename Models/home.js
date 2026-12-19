const mongoose = require("mongoose");
const { deletePhoto } = require("../utils/uploadUtil");
const { isPrice } = require("../utils/stays");
const { Schema } = mongoose;
const stay = new Schema({
  guest: { type: Schema.Types.ObjectId, required: true },
  arrival: String,
  departure: String,
  total: Number,
  stars: Number,
  review: String,
});
const homeSchema = new Schema({
  // Legacy listings remain public but read-only until ownership is verified.
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    index: true,
    select: false,
  },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  price: {
    type: String,
    required: true,
    validate: isPrice,
  },
  location: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, maxlength: 4000 },
  photoUrl: String,
  rating: Number,
  photo: { type: Buffer, select: false },
  mime: { type: String, select: false },
  stays: { type: [stay], select: false },
});
homeSchema.index({ photoUrl: 1 });
homeSchema.index({ "stays.guest": 1 });
homeSchema.post("findOneAndDelete", async (home) => {
  if (!home) return;
  deletePhoto(home.photoUrl);
  await mongoose
    .model("User")
    .updateMany({ favorites: home._id }, { $pull: { favorites: home._id } });
});
module.exports = mongoose.model("Home", homeSchema);
