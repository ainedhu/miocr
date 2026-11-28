# Mistral OCR — paragon na tabelę

Aplikacja webowa, która zamienia zdjęcie paragonu na tabelę pozycji (produkt, kategoria, ilość, cena za sztukę, cena × ilość). Dwa dostawcy ekstrakcji, wybierane zmienną `OCR_PROVIDER`:

- `mistral` (domyślny) — API Mistral, model **`mistral-ocr-latest`** z ekstrakcją strukturalną (Document AI Annotations), przez oficjalny SDK TypeScript (`@mistralai/mistralai`)
- `local` — **model lokalny przez Ollamę** (structured outputs, bez chmury), np. `qwen2.5vl:7b` lub `pixtral:12b`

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

## Model lokalny (Ollama) — branch `local-model`

Ta gałąź dodaje dostawcę `local` — ten sam prompt i schema Zod, ale ekstrakcja idzie do lokalnie działającej Ollamy (koniec na `/api/chat` ze `format` = JSON schema). Bez klucza Mistral — działa w pełni offline.

```bash
ollama pull qwen2.5vl:7b        # ~6 GB; alternatywa: pixtral:12b (~8 GB, 4-bit)
OCR_PROVIDER=local npm start
node scripts/extract-receipt-local.js           # wersja konsolowa
```

Na NAS (Intel N305, iGPU bez oficjalnego wsparcia Ollamy → inferencja CPU): 7B w kwantyzacji 4-bit liczy ok. 2–6 tok/s, czyli paragon w 1–3 min. Przy 30–40 paragonach miesięcznie to akceptowalne.

Cały stack w kontenerach:

```bash
docker compose up -d --build
docker compose exec ollama ollama pull qwen2.5vl:7b
# aplikacja: http://localhost:3000, Ollama widoczna tylko wewnątrz sieci compose
```

## Docker (Mistral cloud)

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
- `localProvider.js` — dostawca lokalny (Ollama, structured outputs)
- `scripts/extract-receipt-local.js` — konsolowa ekstrakcja lokalna
- `docker-compose.yml` — stack NAS: appka + Ollama (dostawca `local`)
- `Dockerfile` — obraz `node:22-alpine`, wieloetapowy build, użytkownik `node`
- `.env.example` — wzór pliku z kluczem API i konfiguracją dostawcy
