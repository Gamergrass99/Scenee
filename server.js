const express = require("express");
const multer = require("multer");
const { google } = require("googleapis");
const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");

const app = express();
const PORT = process.env.PORT || 3000;
const FOLDER_ID = process.env.DRIVE_FOLDER_ID || "17bQwLIJn4ogsw2nPgDP2qZ_KSp2k0JD1";
const NAMES_FILE = path.join(__dirname, "names.json");

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const pdf = file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");
    cb(pdf ? null : new Error("Please upload a PDF file."), pdf);
  }
});

function getNames() {
  return JSON.parse(fs.readFileSync(NAMES_FILE, "utf8"));
}

function getDrive() {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    throw new Error("Google Drive credentials are not configured.");
  }
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive"]
  });
  return google.drive({ version: "v3", auth });
}

app.get("/api/names", (_req, res) => {
  try {
    res.json(getNames().map(({ name, number }) => ({ name, number })));
  } catch {
    res.status(500).json({ error: "Could not load the participant list." });
  }
});

app.post("/api/upload", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Choose a PDF first." });

    const name = String(req.body.name || "").trim();
    const number = String(req.body.number || "").trim();
    const person = getNames().find(p =>
      String(p.number) === number && String(p.name).toLowerCase() === name.toLowerCase()
    );
    if (!person) return res.status(400).json({ error: "Select a valid name from the list." });

    const drive = getDrive();
    const filename = number + ".pdf";
    const existing = await drive.files.list({
      q: "'" + FOLDER_ID + "' in parents and name = '" + filename + "' and trashed = false",
      fields: "files(id,name)",
      pageSize: 1
    });
    if (existing.data.files && existing.data.files.length) {
      return res.status(409).json({ error: "A submission already exists for this number. Contact the organiser for help." });
    }

    const created = await drive.files.create({
      requestBody: { name: filename, parents: [FOLDER_ID], mimeType: "application/pdf" },
      media: { mimeType: "application/pdf", body: Readable.from(req.file.buffer) },
      fields: "id,name,webViewLink"
    });

    res.json({
      success: true,
      filename: created.data.name,
      link: created.data.webViewLink || ("https://drive.google.com/file/d/" + created.data.id + "/view")
    });
  } catch (err) {
    console.error("Upload error:", err.message);
    res.status(500).json({ error: "Upload failed. Please contact the organiser." });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "PDF must be 20 MB or smaller." });
  }
  res.status(400).json({ error: err.message || "Invalid upload." });
});

app.listen(PORT, () => console.log("Scenee portal running on port " + PORT));
