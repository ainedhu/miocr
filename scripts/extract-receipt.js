import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Mistral } from "@mistralai/mistralai";
import { responseFormatFromZodObject } from "@mistralai/mistralai/extra/structChat.js";
import { MODEL, ParagonSchema, PROMPT } from "../receiptSchema.js";

const imagePath = process.argv[2] || "examples/paragon-przyklad.png";
const mime = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
}[path.extname(imagePath).toLowerCase()];
if (!mime) {
  console.error("Nieobsługiwany format obrazu:", imagePath);
  process.exit(1);
}

const apiKey = process.env.MISTRAL_API_KEY;
if (!apiKey) {
  console.error("Brak zmiennej środowiskowej MISTRAL_API_KEY.");
  process.exit(1);
}

const client = new Mistral({ apiKey });

const dataUrl = `data:${mime};base64,${fs.readFileSync(imagePath).toString("base64")}`;

console.log(`Przetwarzam ${imagePath} (model: ${MODEL})...\n`);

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
  console.error("Błąd Mistral API:", err.message || err);
  process.exit(1);
}

if (typeof receipt === "string") {
  try {
    receipt = JSON.parse(receipt);
  } catch {
    console.error("Adnotacja dokumentu nie jest poprawnym JSON:", receipt);
    process.exit(1);
  }
}

if (!receipt || typeof receipt !== "object" || !Array.isArray(receipt.pozycje)) {
  console.error("API nie zwróciło oczekiwanej adnotacji dokumentu.");
  console.error("Klucze odpowiedzi:", Object.keys(response || {}));
  process.exit(1);
}

console.log(`Sklep: ${receipt.sklep}`);
console.log(`Data:  ${receipt.data}\n`);
console.table(
  receipt.pozycje.map((p) => ({
    produkt: p.produkt,
    kategoria: p.kategoria || "",
    ilość: p.ilosc,
    "cena/szt": p.cena_za_sztuke.toFixed(2),
    "cena × ilość": p.cena_razy_ilosc.toFixed(2),
  }))
);

const sumaPozycji = receipt.pozycje.reduce((s, p) => s + p.cena_razy_ilosc, 0);
console.log(`Suma pozycji: ${sumaPozycji.toFixed(2)} PLN`);
if (receipt.suma != null) {
  const roznica = Math.abs(sumaPozycji - receipt.suma);
  console.log(
    `Suma paragonu: ${receipt.suma.toFixed(2)} PLN ` +
      (roznica <= 0.02 ? "(zgodna)" : `⚠️ ROZBIEŻNOŚĆ ${roznica.toFixed(2)} PLN`)
  );
}
