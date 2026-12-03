const mongoose = require("mongoose");
const Home = require("../Models/home");
const { deletePhoto } = require("../utils/uploadUtil");

exports.getAddHome = (req, res, next) => {
  res.render("host/edit-home", {
    title: "Add Home",
    currentPage: "addHome",
    editing: false,
  });
};

exports.getHostHomeList = (req, res, next) => {
  Home.find()
    .then((homes) => {
      res.render("host/host-home-list", {
        addedHomes: homes,
        title: "BNB HOME",
        currentPage: "host-home-list",
      });
    })
    .catch(next);
};

exports.postDeleteHome = async (req, res, next) => {
  const homeId = req.params.homeId;
  if (!mongoose.isValidObjectId(homeId)) {
    return res.redirect("/host/host-home-list");
  }

  try {
    await Home.findOneAndDelete({ _id: homeId });
    res.redirect("/host/host-home-list");
  } catch (err) {
    next(err);
  }
};

exports.postAddHome = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).send("<h1>No file uploaded</h1>");
  }
  const { name, price, location, rating, description } = req.body;
  // Leading "/" is important so image URLs resolve from any route
  const photoUrl = "/uploads/" + req.file.filename;
  const home = new Home({
    name,
    price,
    location,
    rating,
    photoUrl,
    description,
  });

  try {
    await home.save();
    res.render("host/homeAdded", {
      addedHome: req.body,
      title: "Home Added",
      currentPage: "homeAdded",
    });
  } catch (err) {
    deletePhoto(photoUrl);
    next(err);
  }
};

exports.postEditHome = async (req, res, next) => {
  const { id, name, price, location, rating, description, removePhoto } =
    req.body;

  if (!mongoose.isValidObjectId(id)) {
    if (req.file) deletePhoto("/uploads/" + req.file.filename);
    return res.redirect("/host/host-home-list");
  }

  try {
    const home = await Home.findById(id);
    if (!home) {
      if (req.file) deletePhoto("/uploads/" + req.file.filename);
      return res.redirect("/host/host-home-list");
    }

    home.name = name;
    home.price = price;
    home.location = location;
    home.rating = rating;
    // Only replace the photo if a new file was uploaded, otherwise keep or delete per form input
    if (req.file) {
      deletePhoto(home.photoUrl);
      home.photoUrl = "/uploads/" + req.file.filename;
    } else if (removePhoto === "on") {
      deletePhoto(home.photoUrl);
      home.photoUrl = "";
    }
    home.description = description;
    await home.save();
    res.redirect("/host/host-home-list");
  } catch (err) {
    if (req.file) deletePhoto("/uploads/" + req.file.filename);
    next(err);
  }
};

exports.getEditHome = async (req, res, next) => {
  const homeId = req.params.homeId;
  const editing = req.query.editing === "true";

  if (!mongoose.isValidObjectId(homeId)) {
    return res.redirect("/host/host-home-list");
  }

  try {
    const home = await Home.findById(homeId);
    if (!home) {
      console.log("Home not found for editing");
      return res.redirect("/host/host-home-list");
    }

    res.render("host/edit-home", {
      editing: editing,
      home: home,
      title: "Edit Home",
      currentPage: "edit-home",
    });
  } catch (err) {
    next(err);
  }
};
