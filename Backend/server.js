require('dotenv').config();
const pool = require("./db"); 
const express = require('express');
// const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const app = express();
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');
const authMiddleWare = require('./middleware/auth');
const sensitiveInfoRoutes = require('./routes/sensitiveInfo');




// app.use(cors({
//   origin: 'http://sddec26-08.ece.iastate.edu:8080',
//     methods: ['GET', 'POST', 'PUT', 'DELETE'],
//     credentials: true
// }));

app.use(express.json());
app.use(cookieParser());
app.use('/users', authRoutes);
/*Annie added: I added this so that server would serve frontend files  */
const path = require("path");
app.use(express.static(path.join(__dirname, "../Frontend")));
app.use("/",sensitiveInfoRoutes);
//-----------------------------------------------------------------------

// PostgreSQL connection
// const pool = new Pool({
//   user: "rec_admin",
//   host: "localhost",
//   database: "rec_program_db",
//   password: "strongpassword",
//   port: 5432,
// });

// ------------------- Logging -------------------
app.use((req, res, next) => {
  console.log("Request:", req.method, req.url);
  next();
});

// ------------------- TEST ROUTE -------------------
app.get("/test", (req, res) => {
  console.log("test route hit");
  res.send("API working");
});
// ------------------- DB Test  --------------------
app.get("/dbtest", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      status: "Database connected",
      time: result.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Database connection failed");
  }
});

// ------------------- AUTH ROUTES -------------------

// Login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }

  try {
    const result = await pool.query(
      "SELECT user_id, email, password_hash FROM users WHERE email = $1",
      [email]
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    res.json({ user_id: user.user_id });
  } catch (err) {
    console.error(err);
    res.status(500).send("Login failed");
  }
});


// ------------------- USERS ROUTES -------------------

// Get all users
app.get("/users", async (req, res) => {
  const { role } = req.query;

  try {
    let result;
    if (role) {
      result = await pool.query("SELECT * FROM users WHERE role = $1", [role]);
    } else {
      result = await pool.query("SELECT * FROM users");
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch users");
  }
});

// app.post("/users/login", async (req, res) => {
//   const { email, password } = req.body;
//
//   try {
//     const result = await pool.query("SELECT * FROM users WHERE email = $1 AND password_hash = $2 LIMIT 1", [email, password]);
//
//     const user = result.rows[0];
//
//     if (!user) return res.status(401).json({ message: 'Invalid credentials' });
//
//     res.json({message: 'Loggin in', user});
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Failed to fetch users");
//   }
// });



// Get single user by ID
app.get("/users/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM users WHERE user_id = $1", [id]);
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch user");
  }
});

// Create user
app.post("/users", async (req, res) => {
  const { first_name, last_name, email,password, role } = req.body;
  if (
  !first_name?.trim() ||
  !last_name?.trim() ||
  !email?.trim() ||
  !password?.trim()
) {
  return res.status(400).json({
    message: "All fields (first name, last name, email, password) are required"
  });
}
  try {
    const hashedPassword =  await bcrypt.hash(password,10);
    const result = await pool.query(
      "INSERT INTO users (first_name, last_name, email, role,password_hash) VALUES ($1,$2,$3,$4,$5) RETURNING user_id,first_name, last_name,email,role, created_at",
      [first_name, last_name, email, role || "participant",hashedPassword]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
	if(err.code === "23505"){
	return res.status(409).json({message:"Email already exists"});
}
    res.status(500).send("Failed to create user");
  }
});

// Update user
app.put("/users/:id", async (req, res) => {
  const { id } = req.params;
  const { first_name, last_name, email, role } = req.body;

  if (!first_name?.trim() || !last_name?.trim() || !email?.trim()) {

    return res.status(400).json({

      message: "First name, last name, and email are required"

    });

  }
  try {
    const result = await pool.query(
      "UPDATE users SET first_name=$1, last_name=$2, email=$3 WHERE user_id=$4 RETURNING user_id, first_name, last_name, email, role, student_id_number",
      [first_name, last_name, email, id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === "23505") {
      return res.status(409).json({ message: "Email already exists" });
    }
    res.status(500).send("Failed to update user");
  }
});

// Delete user
app.delete("/users/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM users WHERE user_id = $1", [id]);
    res.send({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete user");
  }
});

// ------------------- PROGRAMS ROUTES -------------------

// Get all programs
app.get("/programs", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM programs");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch programs");
  }
});

// Get single program by ID
app.get("/programs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM programs WHERE program_id = $1", [id]);
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch program");
  }
});

// Create program
app.post("/programs", async (req, res) => {
  const { program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO programs (program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [program_name, description, max_participants, start_date, end_date, cost || 0, category, image_url, itinerary, packing_list, status || "open"]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to create program");
  }
});

// Update program
app.put("/programs/:id", async (req, res) => {
  const { id } = req.params;
  const { program_name, description, max_participants, start_date, end_date, cost, category, image_url, itinerary, packing_list, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE programs SET program_name=$1, description=$2, max_participants=$3, start_date=$4, end_date=$5, cost=$6, category=$7, image_url=$8, itinerary=$9, packing_list=$10, status=$11
       WHERE program_id=$12 RETURNING *`,
      [program_name, description, max_participants, start_date, end_date, cost || 0, category, image_url || null, itinerary || null, packing_list || null, status || "open", id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update program");
  }
});

// Delete program
app.delete("/programs/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM programs WHERE program_id = $1", [id]);
    res.send({ message: "Program deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete program");
  }
});

// ------------------- REGISTRATIONS ROUTES -------------------

// Get all registrations
app.get("/registrations", async (req, res) => {
  const { user_id, program_id, status, paid, dietary_restrictions, medical_information, emergencycontact_name, emergencycontact_phonenumber, waiver } = req.query;

  try {
    let query = "SELECT * FROM registrations";
    let values = [];
    let conditions = [];

    if (user_id) {
      values.push(user_id);
      conditions.push(`user_id = $${values.length}`);
    }

    if (program_id) {
      values.push(program_id);
      conditions.push(`program_id = $${values.length}`);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    const result = await pool.query(query, values);
    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch registrations");
  }
});

// Get full registrations with joined user/program info
app.get("/registrations/full", async (req, res) => {
  const { user_id } = req.query;

  try {
    let query = `
      SELECT
        r.registration_id,
        r.user_id,
        r.program_id,
        r.registration_date,
        r.status,
	r.paid,
	r.dietary_restrictions,
	r.medical_information,
	r.emergencycontact_name,
	r.emergencycontact_phonenumber,
	r.waiver,
        u.first_name,
        u.last_name,
        u.email,
        p.program_name,
        p.description
      FROM registrations r
      JOIN users u ON u.user_id = r.user_id
      JOIN programs p ON p.program_id = r.program_id
    `;

    const values = [];

    if (user_id) {
      values.push(user_id);
      query += ` WHERE r.user_id = $1`;
    }

    query += " ORDER BY r.registration_id";

    const result = await pool.query(query, values);
    res.json(result.rows);

  } catch (err) {
    console.error("Failed to fetch full registrations:", err);
    res.status(500).send("Failed to fetch full registrations");
  }
});

// Get single registration
app.get("/registrations/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM registrations WHERE registration_id=$1", [id]);
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch registration");
  }
});

// Create registration
app.post("/registrations", async (req, res) => {
  const { user_id, program_id, status } = req.body;
 // Added: basic validation for required fields
  if (!user_id || !program_id) {
    return res.status(400).json({ message: "user_id and program_id are required" });
  }

  try {
    // Added: check if user is already registered for this program (duplicate prevention)
    const existingRegistration = await pool.query(
      `SELECT * FROM registrations WHERE user_id = $1 AND program_id = $2`,
      [user_id, program_id]
    );

    // Added: if duplicate exists, return 409 Conflict
    if (existingRegistration.rows.length > 0) {
      return res.status(409).json({ message: "User is already registered for this program" });
    }

    // Updated: insert only if no duplicate found
    const result = await pool.query(
      `INSERT INTO registrations (user_id, program_id, status)
       VALUES ($1, $2, $3)
       RETURNING registration_id, user_id, program_id, registration_date, status`,
      [user_id, program_id, status || "active"]
    );

    res.status(201).json(result.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create registration" });
  }
});

// Update registration
app.put("/registrations/:id", async (req, res) => {
  const { id } = req.params;
  const { user_id, program_id, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE registrations SET user_id=$1, program_id=$2, status=$3
       WHERE registration_id=$4 RETURNING *`,
      [user_id, program_id, status, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update registration");
  }
});

// Delete registration
app.delete("/registrations/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM registrations WHERE registration_id=$1", [id]);
    res.send({ message: "Registration deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to delete registration");
  }
});

// ------------------- START SERVER -------------------
app.listen(3000, "0.0.0.0", () => {
  console.log("Server running on port 3000");
});
