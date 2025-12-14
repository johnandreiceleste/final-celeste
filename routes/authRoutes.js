const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const User = require("../models/User");
const requireLogin = require("../middleware/requireLogin");


const validateRegistration = (username, password) => {
  const errors = {};

  if (!username?.trim()) {
    errors.username = { message: "Username is required" };
  }

  if (!password?.trim()) {
    errors.password = { message: "Password is required" };
  } else if (password.length < 6) {
    errors.password = { message: "Password must be at least 6 characters" };
  }

  return errors;
};

const validateLogin = (username, password) => {
  if (!username) return "Username is required";
  if (!password) return "Password is required";
  return null;
};


router.get("/", (req, res) => {
  res.redirect("/users/login");
});


router.get("/index", requireLogin, async (req, res) => {
  const users = await User.find({}, "username createdAt");
  res.render("index", { users });
});


router.get("/register", (req, res) => {
  res.render("register", {
    errors: null,
    values: { username: "", password: "" },
  });
});

router.post("/register", async (req, res) => {
  const { username, password } = req.body;
  const errors = validateRegistration(username, password);

  if (Object.keys(errors).length > 0) {
    return res.render("register", { errors, values: req.body });
  }

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.render("register", {
        errors: { username: { message: "Username already exists" } },
        values: req.body,
      });
    }

    await User.create({
      username,
      password: await bcrypt.hash(password, 10),
    });


    res.redirect("/users/login");
  } catch (error) {
    res.render("register", {
      errors: { general: { message: "Registration failed" } },
      values: req.body,
    });
  }
});


router.get("/login", (req, res) => {
  res.render("login", {
    error: "",
    values: { username: "", password: "" },
  });
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const error = validateLogin(username, password);

  if (error) {
    return res.render("login", { error, values: req.body });
  }

  try {
    const user = await User.findOne({ username });

    if (user && (await bcrypt.compare(password, user.password))) {
      req.session.userId = user._id;
      return res.redirect("/users/index");
    }

    res.render("login", {
      error: "Invalid username or password",
      values: req.body,
    });
  } catch (error) {
    res.render("login", {
      error: "Login failed",
      values: req.body,
    });
  }
});


router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/users/login");
  });
});

module.exports = router;
