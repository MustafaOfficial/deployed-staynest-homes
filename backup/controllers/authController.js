const bcrypt = require("bcryptjs");
const { validationResult } = require("express-validator");
const User = require("../Models/user");

exports.getSignup = (req, res) => {
  res.render("auth/signup", {
    title: "Sign Up",
    currentPage: "signup-page",
    errors: [],
    oldInput: {},
  });
};

exports.postSignup = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).render("auth/signup", {
      title: "Sign Up",
      currentPage: "signup-page",
      errors: errors.array(),
      oldInput: {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        role: req.body.role,
        terms: req.body.terms,
      },
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(req.body.password, 12);

    const user = new User({
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      email: req.body.email,
      password: hashedPassword,
      role: req.body.role,
    });

    await user.save();
    res.redirect("/login");
  } catch (err) {
    console.error("Server Error while saving:", err);
    return res.status(500).render("auth/signup", {
      title: "Sign Up",
      currentPage: "signup-page",
      errors: [],
      serverError:
        "Error while contacting or saving to the server. Please try again.",
      oldInput: {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        role: req.body.role,
        terms: req.body.terms,
      },
    });
  }
};

exports.getLogin = (req, res) => {
  res.render("auth/login", {
    title: "Login Page",
    currentPage: "login-page",
    editing: false,
    errors: [],
  });
};

exports.postLogin = async (req, res) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    console.log(errors.array());
    return res.status(422).render("auth/login", {
      title: "LOG IN",
      currentPage: "login-page",
      errors: errors.array(),
      oldInput: {
        email: req.body.email,
        password: "",
      },
    });
  }

  try {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
      console.log("Invalid email");
      return res.status(401).render("auth/login", {
        title: "LOG IN",
        currentPage: "login-page",
        errors: [{ msg: "Invalid email or password" }],
        oldInput: {
          email: req.body.email,
          password: "",
        },
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      req.body.password,
      user.password,
    );

    if (!isPasswordCorrect) {
      console.log("Invalid password");
      return res.status(401).render("auth/login", {
        title: "Login Page",
        currentPage: "login-page",
        errors: [{ msg: "Invalid email or password" }],
        oldInput: {
          email: req.body.email,
          password: "",
        },
      });
    }

    req.session.regenerate((err) => {
      // regenerate() destroys the old session in MongoDB and creates a new empty one with a new ID to prevent session fixation attacks
      if (err) {
        console.error(err);
        return res.status(500).render("auth/login", {
          title: "Login Page",
          currentPage: "login-page",
          errors: [
            { msg: "Something went wrong on the server. Please try again." },
          ],
          oldInput: { email: req.body.email, password: "" },
        });
      }

      req.session.isLoggedIn = true;
      // Store plain JSON-safe fields (string _id) to avoid BSON version mismatch in connect-mongodb-session
      req.session.user = {
        _id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      };
      console.log("req.session.isLoggedIn", req.session.isLoggedIn);
      console.log("req.session.user.role", req.session.user.role);
      req.session.save((saveErr) => {
        if (saveErr) {
          console.error(saveErr);
          return res.status(500).render("auth/login", {
            title: "Login Page",
            currentPage: "login-page",
            errors: [
              { msg: "Something went wrong on the server. Please try again." },
            ],
            oldInput: { email: req.body.email, password: "" },
          });
        }
        res.redirect("/home");
      });
    });
  } catch (err) {
    console.error("Server Error during login:", err);
    return res.status(500).render("auth/login", {
      title: "Login Page",
      currentPage: "login-page",
      errors: [
        { msg: "Something went wrong on the server. Please try again." },
      ],
      oldInput: {
        email: req.body.email,
        password: "",
      },
    });
  }
};

exports.postLogout = (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
};
