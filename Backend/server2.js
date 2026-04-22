require("dotenv").config();
const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "../Frontend")));

// Logging
app.use((req, res, next) => {
  console.log("Request:", req.method, req.url);
  next();
});

// Routes
app.use("/users", require("./routes/auth"));
app.use("/users", require("./routes/users"));
app.use("/programs", require("./routes/programs"));
app.use("/registrations", require("./routes/registrations"));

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

app.listen(3003, "0.0.0.0", () => {
<<<<<<< HEAD
<<<<<<< HEAD
  console.log("Server running on port 3002");
=======
  console.log("Server running on port 3003");
>>>>>>> d0a987d36852a800a588a895012ccbdfd357066a
=======
  console.log("Server running on port 3002");
>>>>>>> 7a3dd69c7caaa9c369b92400920b4cf8f2a6113b
});
