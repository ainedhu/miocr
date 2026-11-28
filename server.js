import "dotenv/config";
import express from "express";
import multer from "multer";
import { Mistral } from "@mistralai/mistralai";
import { responseFormatFromZodObject } from "@mistralai/mistralai/extra/structChat.js";
import { MODEL, ParagonSchema, PROMPT, normalizeReceiptAnnotation } from "./receiptSchema.js";
import { extractReceiptLocal } from "./localProvider.js";

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const MAX_SIZE_MB = 10;

const PROVIDER = process.env.OCR_PROVIDER === "local" ? "local" : "mistral";
const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5vl:7b";

let client = null;
if (PROVIDER === "mistral") {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    console.error("Brak zmiennej środowiskowej MISTRAL_API_KEY (dostawca: mistral).");
    process.exit(1);
  }
  client = new Mistral({ apiKey });
}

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

  let rawAnnotation;
  try {
    if (PROVIDER === "local") {
      rawAnnotation = await extractReceiptLocal({
        buffer: req.file.buffer,
        mime: req.file.mimetype,
        ollamaUrl: OLLAMA_URL,
        model: OLLAMA_MODEL,
      });
    } else {
      const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
      const response = await client.ocr.process({
        model: MODEL,
        document: { type: "image_url", imageUrl: dataUrl },
        documentAnnotationFormat: responseFormatFromZodObject(ParagonSchema),
        documentAnnotationPrompt: PROMPT,
        includeImageBase64: true,
      });
      rawAnnotation = response.documentAnnotation;
    }
  } catch (err) {
    console.error("Błąd ekstrakcji:", err.message || err);
    return res
      .status(502)
      .json({ error: "Błąd ekstrakcji: " + (err.message || "nieznany") });
  }

  let receipt;
  try {
    receipt = normalizeReceiptAnnotation(rawAnnotation);
  } catch {
    return res.status(502).json({ error: "Odpowiedź nie jest poprawnym JSON." });
  }

  if (!receipt) {
    return res.status(502).json({ error: "Nie otrzymano oczekiwanej adnotacji paragonu." });
  }

  res.json(receipt);
});

app.listen(PORT, HOST, () => {
  console.log(
    `Serwer działa na http://localhost:${PORT} (host: ${HOST}, dostawca: ${PROVIDER}` +
      (PROVIDER === "local" ? `, model: ${OLLAMA_MODEL} @ ${OLLAMA_URL}` : `, model: ${MODEL}`) +
      ")"
  );
});
