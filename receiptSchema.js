import { z } from "zod";

export const MODEL = "mistral-ocr-latest";

export const PozycjaSchema = z.object({
  produkt: z.string().describe("Nazwa produktu z paragonu"),
  ilosc: z.number().describe("Ilość (liczba, może być ułamkiem, np. 1.5 kg)"),
  cena_za_sztuke: z.number().describe("Cena jednostkowa w PLN"),
  cena_razy_ilosc: z.number().describe("Ilość × cena jednostkowa, w PLN"),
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
  "Pomiń wiersze płatności (GOTÓWKA, RESZTA) i oznaczenia stawek VAT.";
