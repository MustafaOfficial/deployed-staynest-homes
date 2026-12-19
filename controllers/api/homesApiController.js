const { availability, today, isPrice } = require("../../utils/stays");
const Home = require("../../Models/home");
exports.getHomes = async (req, res) => {
  const { q = "", max = "", page = 1 } = req.query;
  const match = {};
  if (typeof q === "string" && q.trim()) {
    const search = new RegExp(
      q
        .trim()
        .slice(0, 80)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    match.$or = [{ location: search }, { name: search }];
  }
  if (
    typeof max === "string" &&
    Number.isFinite(Number(max)) &&
    Number(max) > 0
  )
    match.$expr = {
      $lte: [
        { $convert: { input: "$price", to: "double", onError: Infinity } },
        Number(max),
      ],
    };
  const total = await Home.countDocuments(match);
  const pages = Math.max(1, Math.ceil(total / 9));
  const current = Math.min(pages, Math.max(1, Number.parseInt(page, 10) || 1));
  const homes = await Home.find(match)
    .sort({ _id: -1 })
    .skip((current - 1) * 9)
    .limit(9);
  res.json({ homes, total, pages, page: current });
};
exports.photo = async (req, res) => {
  const doc = await Home.findOne({
    photoUrl: "/api/homes/photo/" + req.params.token,
  }).select("+photo +mime");
  if (!doc?.photo) return res.sendStatus(404);
  res.type(doc.mime).set("X-Content-Type-Options", "nosniff").send(doc.photo);
};
exports.getHomeById = async (req, res) => {
  const id = req.params.homeId;
  const doc = /^[a-f\d]{24}$/i.test(id)
    ? await Home.findById(id).select("+stays").lean()
    : null;
  if (!doc) return res.status(404).json({ message: "Home not found." });
  const { stays = [], ...home } = doc;
  const day = today();
  const reviews = stays
    .filter((s) => s.stars)
    .map(({ stars, review }) => ({ stars, review }));
  res.json({
    home: {
      ...home,
      reviews,
      today: day,
      bookable: isPrice(home.price),
      unavailable: availability(stays, day),
    },
  });
};
