const router = require("express").Router();
const Home = require("../../Models/home");
const { today, isDay, isPrice } = require("../../utils/stays");
router.use((req, res, next) =>
  req.session.user.role === "guest"
    ? next()
    : res.status(403).json({ message: "Guest account required." }),
);
router.get("/", async (req, res) => {
  const guest = req.session.user._id;
  const homes = await Home.find({ "stays.guest": guest }).select("name +stays");
  const bookings = homes.flatMap((h) =>
    h.stays
      .filter((s) => String(s.guest) === guest)
      .map((s) => ({ ...s.toObject(), name: h.name, homeId: h.id })),
  );
  const day = today();
  // Show active and upcoming reservations before past stays, newest past stay first.
  bookings.sort((a, b) => {
    const pastA = a.departure <= day,
      pastB = b.departure <= day;
    if (pastA !== pastB) return pastA ? 1 : -1;
    return pastA
      ? b.departure.localeCompare(a.departure)
      : a.arrival.localeCompare(b.arrival);
  });
  res.json({
    bookings,
    today: day,
  });
});
router.post("/", async (req, res) => {
  const { homeId, arrival, departure, price } = req.body || {};
  if (
    typeof homeId !== "string" ||
    !/^[a-f\d]{24}$/i.test(homeId) ||
    !isDay(arrival) ||
    !isDay(departure) ||
    arrival < today() ||
    departure <= arrival
  )
    return res.status(422).json({
      message: "Choose valid future dates. Checkout must follow check-in.",
    });
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  const home = await Home.findById(homeId);
  if (!home || home.price !== price || !isPrice(price))
    return res
      .status(409)
      .json({ message: "Listing or price changed. Refresh the page." });
  const total = (Math.round(Number(price) * 100) * nights) / 100;
  // Half-open intervals allow check-in on the previous guest's checkout date.
  const result = await Home.updateOne(
    {
      _id: homeId,
      price,
      stays: {
        $not: {
          $elemMatch: {
            arrival: { $lt: departure },
            departure: { $gt: arrival },
          },
        },
      },
    },
    {
      $push: {
        stays: { guest: req.session.user._id, arrival, departure, total },
      },
    },
  );
  if (!result.modifiedCount)
    return res
      .status(409)
      .json({ message: "Dates unavailable. Choose another stay." });
  res.status(201).json({ total });
});
router.param("id", (req, res, next, id) =>
  /^[a-f\d]{24}$/i.test(id)
    ? next()
    : res.status(404).json({ message: "Booking unavailable." }),
);
router.delete("/:id", async (req, res) => {
  const match = {
    _id: req.params.id,
    guest: req.session.user._id,
    arrival: { $gt: today() },
  };
  const result = await Home.updateOne(
    { stays: { $elemMatch: match } },
    { $pull: { stays: match } },
  );
  res.status(result.modifiedCount ? 200 : 409).json({
    message: result.modifiedCount ? "Cancelled" : "Cannot cancel this stay.",
  });
});
router.post("/:id/review", async (req, res) => {
  const { stars, review } = req.body || {};
  if (
    !Number.isInteger(stars) ||
    stars < 1 ||
    stars > 5 ||
    typeof review !== "string" ||
    !review.trim() ||
    review.length > 800
  )
    return res.status(422).json({ message: "Enter a rating and review." });
  const result = await Home.updateOne(
    {
      stays: {
        $elemMatch: {
          _id: req.params.id,
          guest: req.session.user._id,
          departure: { $lte: today() },
          stars: { $exists: false },
        },
      },
    },
    { $set: { "stays.$.stars": stars, "stays.$.review": review.trim() } },
  );
  res.status(result.modifiedCount ? 201 : 409).json({
    message: result.modifiedCount ? "Published" : "Review unavailable.",
  });
});
module.exports = router;
