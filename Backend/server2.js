require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");
const EXPRESS_SERVER_PORT = process.env.EXPRESS_SERVER_PORT;
const app = express();


// Middleware
app.use(express.json());
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  next();
});
app.use(express.static(path.join(__dirname, "../Frontend")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Logging
app.use((req, res, next) => {
  console.log("Request:", req.method, req.url);
  next();
});

//Rate limiting
// const rateLimit = require('express-rate-limit');
// app.use('/users/login', rateLimit({windowMs: 15 * 60 * 1000, max: 20})); 
// Background jobs
require("./utils/scheduler");

// Routes
app.use("/users", require("./routes/auth"));
app.use("/users", require("./routes/users"));
app.use("/programs", require("./routes/programs")); 
app.use("/registrations", require("./routes/registrations"));
app.use("/organizations", require("./routes/organizations"));
app.use("/", require("./routes/sensitiveInfo"));

// Redirect root to login
app.get("/", (req, res) => res.redirect("/login.html"));

// Test routes
app.get("/test", (req, res) => res.send("API working"));

app.get("/dbtest", async (req, res) => {
  const pool = require("./db");
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ status: "Database connected", time: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).send("Database connection failed");
  }
});

app.listen(EXPRESS_SERVER_PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${EXPRESS_SERVER_PORT}`);
});
