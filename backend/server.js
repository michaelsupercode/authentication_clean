import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import jwt from 'jsonwebtoken'
import path from "path";
import { fileURLToPath } from "url";
import { User, connectDB, getDBStatus } from './model/index.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

const PORT = process.env.PORT || 9088;
const app = express();

const ReactAppDistPath = new URL("../front-end/dist/", import.meta.url);
const ReactAppIndex = new URL("../front-end/dist/index.html", import.meta.url);

app.use(express.json());
app.use(cookieParser());
app.use(express.static(ReactAppDistPath.pathname));

const getStatusPayload = () => ({
  status: "Ok",
  service: "user-authentication",
  timestamp: new Date().toISOString(),
  uptimeSeconds: Math.floor(process.uptime()),
  db: getDBStatus(),
});

app.get("/", (req, res) => {
  const status = getStatusPayload();
  res.type("html").send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Server Status</title>
    <style>
      body { font-family: Segoe UI, Arial, sans-serif; margin: 2rem; background: #f6f8fb; color: #1f2937; }
      .card { max-width: 640px; background: #fff; border: 1px solid #d1d5db; border-radius: 12px; padding: 1.25rem 1.5rem; }
      h1 { margin-top: 0; }
      code { background: #eef2ff; padding: 0.15rem 0.35rem; border-radius: 4px; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Server Status: ${status.status}</h1>
      <p><strong>Service:</strong> ${status.service}</p>
      <p><strong>Timestamp:</strong> ${status.timestamp}</p>
      <p><strong>Uptime:</strong> ${status.uptimeSeconds}s</p>
      <p><strong>DB:</strong> ${status.db}</p>
      <p>JSON endpoint: <code>/api/status</code></p>
    </div>
  </body>
</html>`);
});


app.get("/api/status", (req, res) => {
  res.send(getStatusPayload());
});

app.post("/api/signup", async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.redirect("/login") 
    }
    const newUser = new User({ name, email });
    newUser.setPassword(password);
    await newUser.save();

    return res.status(201).json({ message: "Benutzer erfolgreich erstellt" });
  } catch (error) {
    return res.status(500).json({ error: "Serverfehler beim Erstellen des Benutzers" });
  }
});


app.post("/api/login", async (req, res) => {
  const { email, password } = req.body

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ error: "UngÃ¼ltige E-Mail oder Passwort" });
    }
    const isPasswordValid = user.verifyPassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: "UngÃ¼ltige E-Mail oder Passwort" });
    }
    const token = user.generateAuthToken({ email });
    res.cookie("auth", token, { httpOnly: true, maxAge: 1000 * 60 * 30 });
    return res.status(200).json({ message: "Anmeldung erfolgreich", data: { token } })

  } catch (error) {
    return res.status(500).json({ error: "Login fehlgeschlagen" });
  }
})


const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  let token = authHeader && authHeader.split(" ")[1]; 

  if (!token && req?.cookies?.auth) {
    token = req.cookies.auth;
  }

  if (!token) {
    return res.sendStatus(401); 
  }

  jwt.verify(token, process.env.TOKEN_SECRET, (err, user) => {
    if (err) {
      return res.sendStatus(403); 
    }

    req.user = user; 
    next(); 
  });
};

app.get("/api/logout", (req, res) => {
  res.clearCookie("auth");
  res.send("OK")
})


app.get("/api/secure", authenticateToken, (req, res) => {
  res.json(req.user);
});

app.get("/*", (req, res) => {
  res.sendFile(ReactAppIndex.pathname);
});

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log("Server running on Port: ", PORT);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
};

startServer();

