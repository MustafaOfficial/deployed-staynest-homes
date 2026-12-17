const mongoose = require("mongoose");
const User = require("../Models/user");
const Home = require("../Models/home");

exports.getIndex = (req, res, next) => {
  res.redirect("/home");
};

exports.getHome = (req, res, next) => {
  Home.find()
    .then((homes) => {
      res.render("store/home-list", {
        addedHomes: homes,
        title: "BNB HOME",
        currentPage: "home",
      });
    })
    .catch(next);
};

exports.postAddToFavourites = (req, res, next) => {
  const homeId = req.body.id;

  if (!req.session.user) {
    return res.redirect("/login");
  }

  if (!mongoose.isValidObjectId(homeId)) {
    return res.redirect("/home");
  }

  User.findByIdAndUpdate(req.session.user._id, {
    $addToSet: { favorites: homeId },
  })
    .then(() => {
      res.redirect("/home");
    })
    .catch(next);
};

exports.getBookings = (req, res, next) => {
  Home.find()
    .then((homes) => {
      res.render("store/bookings", {
        addedHomes: homes,
        title: "Bookings",
        currentPage: "bookings",
      });
    })
    .catch(next);
};

exports.getHomeDetail = (req, res, next) => {
  const homeId = req.params.homeId;
  if (!mongoose.isValidObjectId(homeId)) {
    return res.redirect("/home");
  }

  Home.findOne({ _id: homeId })
    .then((home) => {
      if (!home) {
        return res.redirect("/home");
      }
      res.render("store/home-detail", {
        home,
        homeId,
        title: "Home Detail",
        currentPage: "home",
      });
    })
    .catch(next);
};

exports.getReserve = async (req, res, next) => {
  const homeId = req.params.homeId;
  if (!mongoose.isValidObjectId(homeId)) {
    return res.redirect("/home");
  }

  try {
    const home = await Home.findById(homeId);
    if (!home) {
      return res.redirect("/home");
    }
    res.render("store/reserve", {
      home,
      title: "Reserve Home",
      currentPage: "bookings",
    });
  } catch (err) {
    next(err);
  }
};

exports.getFavourites = async (req, res, next) => {
  if (!req.session.user) {
    return res.redirect("/login");
  }

  try {
    const user = await User.findById(req.session.user._id).populate(
      "favorites",
    );
    const favouriteHomes = user && user.favorites ? user.favorites : [];
    res.render("store/favourites", {
      favouriteHomes: favouriteHomes,
      title: "favourites",
      currentPage: "favourites",
    });
  } catch (err) {
    next(err);
  }
};

exports.postRemoveFromFavorites = (req, res, next) => {
  const homeId = req.params.homeId;

  if (!req.session.user) {
    return res.redirect("/login");
  }

  if (!mongoose.isValidObjectId(homeId)) {
    return res.redirect("/favourites");
  }

  User.findByIdAndUpdate(req.session.user._id, {
    $pull: { favorites: homeId },
  })
    .then(() => {
      res.redirect("/favourites");
    })
    .catch(next);
};
