import { z } from "zod";

export const MODEL = "mistral-ocr-latest";

export const KATEGORIE = [
  "Rozrywka",
  "Dom zakupy",
  "Zwierzęta",
  "Jedzenie na mieście i dowóz",
  "Ubrania",
  "Samochód",
  "Inny",
];

export const PozycjaSchema = z.object({
  produkt: z.string().describe("Nazwa produktu z paragonu"),
  ilosc: z.number().describe("Ilość (liczba, może być ułamkiem, np. 1.5 kg)"),
  cena_za_sztuke: z.number().describe("Cena jednostkowa w PLN"),
  cena_razy_ilosc: z.number().describe("Ilość × cena jednostkowa, w PLN"),
  kategoria: z
    .enum(KATEGORIE)
    .describe(
      "Kategoria wydatku. Rozrywka: chipsy, słodycze, piwo, wino, kino. " +
        "Dom zakupy: jedzenie podstawowe, chemia domowa, apteka. " +
        "Zwierzęta: karma, worki na kupe, weterynarz, akcesoria. " +
        "Jedzenie na mieście i dowóz: restauracje, fast food, dostawa. " +
        "Ubrania: odzież i obuwie. Samochód: paliwo, serwis, części. " +
        "Inny: wydatki ad hoc, wszystko pozostałe."
    ),
});

export const ParagonSchema = z.object({
  data: z.string().describe("Data zakupu w formacie YYYY-MM-DD"),
  sklep: z.string().describe("Nazwa sklepu"),
  pozycje: z.array(PozycjaSchema).describe("Lista pozycji na paragonie"),
  suma: z
    .number()
    .describe("Suma paragonu w PLN (wiersz SUMA, bez oznaczeń VAT)")
    .nullable(),
});

export const PROMPT =
  "To zdjęcie polskiego paragonu fiskalnego. Wyciągnij datę zakupu, nazwę sklepu, " +
  "wszystkie pozycje produktowe oraz sumę paragonu. Ilość może być ułamkiem (np. 1,5 kg). " +
  "Kwoty są w PLN, zapisane z przecinkiem dziesiętnym — zamień na liczby. " +
  "Pomiń wiersze płatności (GOTÓWKA, RESZTA) i oznaczenia stawek VAT. " +
  "Każdej pozycji przypisz kategorię z podanej listy.";

export function normalizeReceiptAnnotation(receipt) {
  if (typeof receipt === "string") {
    const trimmed = receipt.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    receipt = JSON.parse(trimmed);
  }
  if (!receipt || typeof receipt !== "object" || !Array.isArray(receipt.pozycje)) {
    return null;
  }
  const pozycje = receipt.pozycje.map((p) => ({
    ...p,
    kategoria: KATEGORIE.includes(p.kategoria) ? p.kategoria : "Inny",
  }));
  const sumaPozycji = pozycje.reduce((s, p) => s + (p.cena_razy_ilosc || 0), 0);
  return {
    data: receipt.data ?? null,
    sklep: receipt.sklep ?? null,
    pozycje,
    sumaParagonu: receipt.suma ?? null,
    sumaPozycji,
    zgodna: receipt.suma == null || Math.abs(sumaPozycji - receipt.suma) <= 0.02,
  };
}
