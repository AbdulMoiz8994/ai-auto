const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
dotenv.config();

const app = express();
const server = require("http").createServer(app);

app.use(express.json()); // support JSON-encoded bodies
app.use(express.urlencoded({ extended: true })); // support URL-encoded bodies
app.use(cors());

app.get("/", async (req, res) => {
    console.log("Hello World");
    res.send("The App is Running");
});


app.post("/filter-heygen", async (req, res) => {
  try {
    const { avatar_name } = req.body;
    if (!avatar_name) {
      return res.status(400).json({ status: 400, message: "avatar_name is required" });
    }

    const apiKey = process.env.HEYGEN_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ status: 500, message: "HEYGEN_API_KEY not set in environment" });
    }

    const response = await fetch("https://api.heygen.com/v2/avatars", {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "x-api-key": apiKey,
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      return res.status(response.status).json({ status: response.status, message: errorData });
    }

    const data = await response.json();
    const avatars = data?.data?.avatars || [];
    const found = avatars.find(a => a.avatar_name === avatar_name);
    if (!found) {
      return res.status(404).json({ status: 404, message: "Avatar not found" });
    }
    return res.json({ avatar_id: found.avatar_id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, message: err.message });
  }
});


app.post("/filter-voice", async (req, res) => {
  try {
    const { voice_name } = req.body;
    if (!voice_name) {
      return res.status(400).json({ status: 400, message: "voice_name is required" });
    }

    const apiKey = process.env.HEYGEN_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ status: 500, message: "HEYGEN_API_KEY not set in environment" });
    }

    const response = await fetch("https://api.heygen.com/v2/voices", {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "x-api-key": apiKey,
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      return res.status(response.status).json({ status: response.status, message: errorData });
    }

    const data = await response.json();
    const voices = data?.data?.voices || [];
    const found = voices.find(v => v.name === voice_name);
    if (!found) {
      return res.status(404).json({ status: 404, message: "Voice not found" });
    }
    return res.json({ voice_id: found.voice_id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, message: err.message });
  }
});


app.use((req, res) => {
    res.status(404).send("Route not found");
});

const PORT = 5001;

// migrateData()
server.listen(PORT, () => {
    console.log("Server Running on Port " + PORT);
});