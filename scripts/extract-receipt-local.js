import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { normalizeReceiptAnnotation } from "../receiptSchema.js";
import { extractReceiptLocal } from "../localProvider.js";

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

const ollamaUrl = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const model = process.env.OLLAMA_MODEL || "qwen2.5vl:7b";

const buffer = fs.readFileSync(imagePath);

console.log(`Przetwarzam ${imagePath} (dostawca: local, model: ${model} @ ${ollamaUrl})...\n`);

let rawAnnotation;
try {
  rawAnnotation = await extractReceiptLocal({ buffer, mime, ollamaUrl, model });
} catch (err) {
  console.error("Błąd Ollama:", err.message || err);
  process.exit(1);
}

let receipt;
try {
  receipt = normalizeReceiptAnnotation(rawAnnotation);
} catch {
  console.error("Ollama zwróciło niepoprawny JSON:", String(rawAnnotation).slice(0, 500));
  process.exit(1);
}

if (!receipt) {
  console.error("Ollama nie zwróciło oczekiwanej struktury paragonu.");
  process.exit(1);
}

console.log(`Sklep: ${receipt.sklep}`);
console.log(`Data:  ${receipt.data}\n`);
console.table(
  receipt.pozycje.map((p) => ({
    produkt: p.produkt,
    kategoria: p.kategoria,
    ilość: p.ilosc,
    "cena/szt": p.cena_za_sztuke.toFixed(2),
    "cena × ilość": p.cena_razy_ilosc.toFixed(2),
  }))
);

console.log(`Suma pozycji: ${receipt.sumaPozycji.toFixed(2)} PLN`);
if (receipt.sumaParagonu != null) {
  const roznica = Math.abs(receipt.sumaPozycji - receipt.sumaParagonu);
  console.log(
    `Suma paragonu: ${receipt.sumaParagonu.toFixed(2)} PLN ` +
      (roznica <= 0.02 ? "(zgodna)" : `⚠️ ROZBIEŻNOŚĆ ${roznica.toFixed(2)} PLN`)
  );
}
