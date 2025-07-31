const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
dotenv.config();

const app = express();
const server = require("http").createServer(app);

app.use(express.json()); // support JSON-encoded bodies
app.use(express.urlencoded({ extended: true })); // support URL-encoded bodies
app.use(cors());

const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDNAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});

// Configure multer with Cloudinary storage
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "pdf-uploads",
    allowed_formats: ["pdf"],
    resource_type: "raw",
  },
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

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

// app.post("/upload-pdf", upload.single("pdf"), async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ status: 400, message: "PDF file is required" });
//     }

//     // Get the Cloudinary URL
//     let  cloudinaryUrl = req.file.path;
    
//     console.log("cloudinaryUrl",cloudinaryUrl);

//     cloudinaryUrl = cloudinaryUrl.replace(/\/fl_attachment[^/]*\//, '/');

//     console.log("cloudinaryUrl (browser-friendly):", cloudinaryUrl);
    
//     const formData = new FormData();
//     formData.append("pdf", cloudinaryUrl);

//     // Send the Cloudinary URL to the webhook
//     const webhookResponse = await fetch(
//       "https://serviciosytaxes.app.n8n.cloud/webhook/e1c977a6-654a-433b-b713-1a507c194d02",
//       {
//         method: "POST",
//         body: formData, // no need to set headers manually for FormData

//       }
//     );
//     let data = await webhookResponse.json();

//     console.log("datadata",data);
    

//     // if (!webhookResponse.ok) {
//     //   const errorData = await webhookResponse.text();
//     //   console.error("Webhook error:", errorData);
//     //   return res.status(500).json({ 
//     //     status: 500, 
//     //     message: "Failed to send to webhook",
//     //     webhookError: errorData 
//     //   });
//     // }

//     // const webhookData = await webhookResponse.json();
//     // console.log("webhookData",webhookData);
    

//     return res.json({
//       status: 200,
//       message: "PDF uploaded successfully to Cloudinary",
//       fileUrl: cloudinaryUrl,
//       fileName: req.file.originalname,
//       cloudinaryPublicId: req.file.filename,
//       webhookResponse: data.summary,
//     });

//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({ status: 500, message: err.message });
//   }
// });



app.post("/upload-pdf", upload.array("pdf", 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ status: 400, message: "At least one PDF file is required" });
    }

    const responses = [];

    for (let file of req.files) {
      let cloudinaryUrl = file.path;
      cloudinaryUrl = cloudinaryUrl.replace(/\/fl_attachment[^/]*\//, '/');

      const formData = new FormData();
      formData.append("pdf", cloudinaryUrl);

      const webhookResponse = await fetch(
        "https://serviciosytaxes.app.n8n.cloud/webhook/e1c977a6-654a-433b-b713-1a507c194d02",
        {
          method: "POST",
          body: formData,
        }
      );

      let data = await webhookResponse.json();

      responses.push({
        fileUrl: cloudinaryUrl,
        fileName: file.originalname,
        cloudinaryPublicId: file.filename,
        webhookResponse: data.summary,
      });
    }

    return res.json({
      status: 200,
      message: "PDF(s) uploaded successfully to Cloudinary",
      uploadedFiles: responses,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: 500, message: err.message });
  }
});



// Serve uploaded files
app.use("/uploads", express.static("uploads"));


app.use((req, res) => {
    res.status(404).send("Route not found");
});

const PORT = 5001;

// migrateData()
server.listen(PORT, () => {
    console.log("Server Running on Port " + PORT);
});