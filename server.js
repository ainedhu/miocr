import "dotenv/config";
import express from "express";
import multer from "multer";
import { Mistral } from "@mistralai/mistralai";
import { responseFormatFromZodObject } from "@mistralai/mistralai/extra/structChat.js";
import { MODEL, KATEGORIE, ParagonSchema, PROMPT } from "./receiptSchema.js";

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";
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

app.post("/api/paragon", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Nie przesłano pliku obrazu." });
  }

  const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

  let receipt;
  try {
    const response = await client.ocr.process({
      model: MODEL,
      document: { type: "image_url", imageUrl: dataUrl },
      documentAnnotationFormat: responseFormatFromZodObject(ParagonSchema),
      documentAnnotationPrompt: PROMPT,
      includeImageBase64: true,
    });
    receipt = response.documentAnnotation;
  } catch (err) {
    console.error("Błąd OCR:", err.message || err);
    return res
      .status(502)
      .json({ error: "Mistral API zwróciło błąd: " + (err.message || "nieznany") });
  }

  if (typeof receipt === "string") {
    try {
      receipt = JSON.parse(receipt);
    } catch {
      return res.status(502).json({ error: "API zwróciło adnotację w nieoczekiwanym formacie." });
    }
  }

  if (!receipt || typeof receipt !== "object" || !Array.isArray(receipt.pozycje)) {
    return res.status(502).json({ error: "API nie zwróciło oczekiwanej adnotacji paragonu." });
  }

  const sumaPozycji = receipt.pozycje.reduce((s, p) => s + p.cena_razy_ilosc, 0);
  const pozycje = receipt.pozycje.map((p) => ({
    ...p,
    kategoria: KATEGORIE.includes(p.kategoria) ? p.kategoria : "Inny",
  }));
  res.json({
    data: receipt.data ?? null,
    sklep: receipt.sklep ?? null,
    pozycje,
    sumaParagonu: receipt.suma ?? null,
    sumaPozycji,
    zgodna: receipt.suma == null || Math.abs(sumaPozycji - receipt.suma) <= 0.02,
  });
});

app.listen(PORT, HOST, () => {
  console.log(`Serwer działa na http://localhost:${PORT} (host: ${HOST}, model: ${MODEL})`);
});
