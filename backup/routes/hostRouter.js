//core modules
const path = require("path");

// external modules
const express = require("express");

//local modules
const rootPath = require("../utils/rootPathUtil");
const { title } = require("process");
const hostController = require("../controllers/hostController");
const uploadPhoto = require("../middleware/uploadPhoto");

const hostRouter = express.Router();

hostRouter.get("/add-home", hostController.getAddHome);
hostRouter.get("/host-home-list", hostController.getHostHomeList);

// Route-specific Multer middleware (`uploadPhoto`) runs only after `requireHost` in app.js
hostRouter.post("/add-home", uploadPhoto, hostController.postAddHome);
hostRouter.get("/edit-home/:homeId", hostController.getEditHome);
hostRouter.post("/edit-home", uploadPhoto, hostController.postEditHome);
hostRouter.post("/delete-home/:homeId", hostController.postDeleteHome);

module.exports = hostRouter;
