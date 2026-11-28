import "dotenv/config";
import express from "express";
import multer from "multer";
import { Mistral } from "@mistralai/mistralai";

const PORT = process.env.PORT || 3000;
const MODEL = "mistral-ocr-latest";
const MAX_SIZE_MB = 10;

const apiKey = process.env.MISTRAL_API_KEY;
if (!apiKey) {
  console.error("Brak zmiennej środowiskowej MISTRAL_API_KEY.");
  process.exit(1);
}

const client = new Mistral({ apiKey });
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
});

const app = express();
app.use(express.static("public"));

app.post("/api/ocr", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Nie przesłano pliku obrazu." });
  }

  const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

  try {
    const ocrResponse = await client.ocr.process({
      model: MODEL,
      document: { type: "image_url", imageUrl: dataUrl },
    });
    const text = (ocrResponse.pages || [])
      .map((page) => page.markdown || "")
      .join("\n\n");
    res.json({ text, model: ocrResponse.model || MODEL });
  } catch (err) {
    console.error("Błąd OCR:", err.message || err);
    res.status(502).json({ error: "Mistral API zwróciło błąd: " + (err.message || "nieznany") });
  }
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Serwer działa na http://localhost:${PORT} (model: ${MODEL})`);
});
