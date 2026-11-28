import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { Mistral } from "@mistralai/mistralai";
import { responseFormatFromZodObject } from "@mistralai/mistralai/extra/structChat.js";

const MODEL = "mistral-ocr-latest";

const PozycjaSchema = z.object({
  produkt: z.string().describe("Nazwa produktu z paragonu"),
  ilosc: z.number().describe("Ilość (liczba, może być ułamkiem, np. 1.5 kg)"),
  cena_za_sztuke: z.number().describe("Cena jednostkowa w PLN"),
  cena_razy_ilosc: z.number().describe("Ilość × cena jednostkowa, w PLN"),
});

const ParagonSchema = z.object({
  data: z.string().describe("Data zakupu w formacie YYYY-MM-DD"),
  sklep: z.string().describe("Nazwa sklepu"),
  pozycje: z.array(PozycjaSchema).describe("Lista pozycji na paragonie"),
});

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

const imagePath = process.argv[2] || "examples/paragon-przyklad.png";
const mime = MIME[path.extname(imagePath).toLowerCase()];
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
    includeImageBase64: true,
    documentAnnotationPrompt:
      "To zdjęcie polskiego paragonu fiskalnego. Wyciągnij datę zakupu, nazwę sklepu " +
      "i wszystkie pozycje produktowe. Ilość może być ułamkiem (np. 1,5 kg). " +
      "Kwoty są w PLN, zapisane z przecinkiem dziesiętnym — zamień na liczby. " +
      "Pomiń wiersze podsumowania (SUMA, GOTÓWKA, RESZTA) i oznaczenia stawek VAT.",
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
  console.error("documentAnnotation:", JSON.stringify(response?.documentAnnotation ?? null, null, 2).slice(0, 2000));
  process.exit(1);
}

console.log(`Sklep: ${receipt.sklep}`);
console.log(`Data:  ${receipt.data}\n`);
console.table(
  receipt.pozycje.map((p) => ({
    produkt: p.produkt,
    ilość: p.ilosc,
    "cena/szt": p.cena_za_sztuke.toFixed(2),
    "cena × ilość": p.cena_razy_ilosc.toFixed(2),
  }))
);

const sumaPolozek = receipt.pozycje.reduce((s, p) => s + p.cena_razy_ilosc, 0);
console.log(`Suma pozycji: ${sumaPolozek.toFixed(2)} PLN`);
