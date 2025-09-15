import express from "express";
import dotenv from "dotenv";
import path from "path";
import ejsMate from "ejs-mate";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import session from "express-session";
import MongoStore from "connect-mongo";

import Entry from "./models/Entry.js";
import User from "./models/User.js";
import { requireLogin } from "./middlewares.js";
import { ExpressError } from "./utils/ExpressError.js";
import { wrapAsync } from "./utils/wrapAsync.js";
dotenv.config();
const app = express();
const port = process.env.PORT || 3030;
app.set("view engine", "ejs");
app.engine("ejs", ejsMate);
app.set("views", path.resolve("views"));
app.use(express.static(path.resolve("public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const dbUrl = process.env.DB_URL ;
const sessionSecret = process.env.SECRET ;

main()
  .then(() => {
    console.log("connection successful");
  })
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect(dbUrl);
}

app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: dbUrl }),
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7 
    }
  })
);

app.get("/", (req, res) => {
  if (req.session.userId) return res.redirect("/journal");
  res.render("index");
});

app.get("/journal", requireLogin, wrapAsync(async (req, res) => {
  const entries = await Entry.find({ userId: req.session.userId }).sort({ date: -1 });
  res.render("journal", { entries });
}));

app.post("/journal", requireLogin, wrapAsync(async (req, res) => {
  await Entry.create({ userId: req.session.userId, text: req.body.text });
  res.redirect("/journal");
}));

app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/login", wrapAsync(async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user) return res.redirect("/login");
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.redirect("/login");
  req.session.userId = user._id;
  res.redirect("/journal");
}));

app.get("/register", (req, res) => {
  res.render("register");
});

app.post("/register", wrapAsync(async (req, res) => {
  const { username, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  await User.create({ username, password: hash });
  res.redirect("/login");
}));

app.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

app.use((req, res, next) => {
  res.status(404).render("404", { url: req.originalUrl });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.statusCode || 500;
  res.status(status).render("error", { error: err });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});