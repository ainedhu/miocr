# Mistral OCR — paragon na tabelę

Aplikacja webowa, która zamienia zdjęcie paragonu na tabelę pozycji (produkt, ilość, cena za sztukę, cena × ilość) za pomocą API Mistral — modelu **`mistral-ocr-latest`** z ekstrakcją strukturalną (Document AI Annotations) i oficjalnym SDK TypeScript (`@mistralai/mistralai`).

Klucz `MISTRAL_API_KEY` jest używany wyłącznie po stronie serwera — nigdy nie trafia do przeglądarki.

## Wymagania

- Node.js ≥ 20.6
- Klucz API Mistral: https://console.mistral.ai

## Instalacja i uruchomienie

```bash
npm install
cp .env.example .env   # i wpisz swój klucz do MISTRAL_API_KEY
npm start
```

Aplikacja będzie dostępna pod adresem http://localhost:3000

## Użycie (web)

1. Otwórz http://localhost:3000
2. Kliknij strefę przesyłania lub przeciągnij zdjęcie paragonu (PNG, JPEG, maks. 10 MB)
3. Kliknij „Rozpoznaj paragon” — zobaczysz tabelę pozycji, sklep, datę, sumę pozycji vs suma paragonu (z walidacją) oraz przycisk **Pobierz CSV** (średniki, UTF-8 BOM — otwiera się bezpośrednio w polskim Excelu)

## Użycie (konsola)

```bash
node scripts/extract-receipt.js                        # przykład z examples/
node scripts/extract-receipt.js ścieżka/do/paragonu.jpg
```

## Docker (NAS)

```bash
docker build -t miocr .
docker run -d --name miocr --restart unless-stopped \
  -p 3000:3000 \
  -e MISTRAL_API_KEY=twój-klucz \
  miocr
```

Obraz nasłuchuje na `0.0.0.0` (ENV `HOST`), poza kontenerem aplikacja domyślnie wiąże się z `127.0.0.1`. Zamiast `-e` można użyć `--env-file .env` lub docker compose.

## Struktura

## Struktura

- `server.js` — serwer Express z endpointem `POST /api/paragon`
- `receiptSchema.js` — wspólna schema Zod (pola paragonu) i prompt ekstrakcji
- `public/index.html` — interfejs: upload, tabela, walidacja sumy, eksport CSV
- `scripts/extract-receipt.js` — wersja konsolowa tej samej ekstrakcji
- `examples/paragon-przyklad.png` — przykładowy paragon do testów
- `Dockerfile` — obraz `node:22-alpine`, wieloetapowy build, użytkownik `node`
- `.env.example` — wzór pliku z kluczem API
