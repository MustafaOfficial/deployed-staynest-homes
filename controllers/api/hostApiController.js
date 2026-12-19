const { availability, today } = require("../../utils/stays");
const Home = require("../../Models/home");
const { deletePhoto } = require("../../utils/uploadUtil");
const { randomUUID } = require("node:crypto");
const owner = (req) => req.session.user._id;
const filter = (req) => ({ _id: req.params.homeId, owner: owner(req) });
const missing = (res) =>
  res.status(404).json({ message: "Listing unavailable." });
exports.getHostHomes = async (req, res) => {
  const docs = await Home.find({ owner: owner(req) })
    .select("+stays")
    .sort({ _id: -1 })
    .lean();
  const day = today();
  const homes = docs.map(({ stays = [], ...home }) => ({
    ...home,
    hasBookings: stays.length > 0,
    upcoming: availability(stays, day),
  }));
  res.json({ homes });
};
exports.editDetails = async (req, res) => {
  const home = await Home.findOne(filter(req));
  return home ? res.json({ home }) : missing(res);
};
async function save(req, res, editing) {
  const {
    name,
    location,
    description = "",
    price,
    removePhoto,
  } = req.body || {};
  if (![name, location, price, description].every((v) => typeof v === "string"))
    return res.status(422).json({ message: "Complete the listing fields." });
  const fields = { name, location, price, description };
  if (req.file) {
    const data = req.file.buffer;
    const mime =
      data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
        ? "image/png"
        : data.subarray(0, 3).toString("hex") === "ffd8ff"
          ? "image/jpeg"
          : null;
    if (!mime)
      return res.status(400).json({ message: "Choose a PNG or JPEG image." });
    Object.assign(fields, {
      photo: data,
      mime,
      photoUrl: "/api/homes/photo/" + randomUUID(),
    });
  } else if (!editing)
    return res.status(400).json({ message: "A photo is required." });
  else if (removePhoto === "on")
    Object.assign(fields, { photo: null, mime: null, photoUrl: "" });
  try {
    if (!editing) {
      const home = await Home.create({ ...fields, owner: owner(req) });
      return res.status(201).json({ home: await Home.findById(home._id) });
    }
    // MongoDB commits the listing and photo atomically. Remove legacy files only afterwards.
    const old = await Home.findOneAndUpdate(
      filter(req),
      { $set: fields },
      { runValidators: true, returnDocument: "before" },
    );
    if (!old) return missing(res);
    if ("photoUrl" in fields) deletePhoto(old.photoUrl);
    return res.json({ home: await Home.findById(old._id) });
  } catch (err) {
    if (err.name !== "ValidationError") throw err;
    return res.status(422).json({
      message:
        "Check name, location and positive price (up to two decimal places).",
    });
  }
}
exports.createHome = (req, res) => save(req, res, false);
exports.updateHome = (req, res) => save(req, res, true);
exports.deleteHome = async (req, res) => {
  const home = await Home.findOneAndDelete({
    ...filter(req),
    "stays.0": { $exists: false },
  });
  if (!home)
    return res.status(409).json({
      message:
        "This home is unavailable or has booking history. Refresh your listings.",
    });
  res.json({ message: "Deleted" });
};
