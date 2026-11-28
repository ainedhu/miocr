# Mistral OCR — paragon na tabelę (wersja API)

Aplikacja webowa zamieniająca zdjęcie paragonu na tabelę pozycji: **produkt, kategoria, ilość, cena za sztukę, cena × ilość**.

Ekstrakcja przez API Mistral — model **`mistral-ocr-latest`** z ekstrakcją strukturalną (Document AI Annotations), oficjalny SDK TypeScript (`@mistralai/mistralai`). Klucz `MISTRAL_API_KEY` używany wyłącznie po stronie serwera.

> Wersja działająca w pełni lokalnie (Ollama, bez chmury) jest na gałęzi [`vibe/local-model`](https://github.com/ainedhu/miocr/tree/vibe/local-model).

## Wymagania

- Node.js ≥ 20.6 (albo Docker)
- Klucz API Mistral z https://console.mistral.ai

## Instalacja i uruchomienie (npm)

```bash
git clone https://github.com/ainedhu/miocr.git
cd miocr
git checkout main
npm install
cp .env.example .env
nano .env            # wpisz MISTRAL_API_KEY=twój-klucz
npm start
```

Aplikacja działa pod http://localhost:3000

Zmienne środowiskowe (`.env`):

| Zmienna | Domyślnie | Opis |
|---|---|---|
| `MISTRAL_API_KEY` | — (wymagana) | klucz API Mistral |
| `PORT` | `3000` | port serwera |
| `HOST` | `127.0.0.1` | adres wiązania (`0.0.0.0` w kontenerze) |

## Instalacja i uruchomienie (Docker)

```bash
git clone https://github.com/ainedhu/miocr.git && cd miocr
docker build -t miocr .
docker run -d --name miocr --restart unless-stopped \
  -p 3000:3000 \
  -e MISTRAL_API_KEY=twój-klucz \
  miocr
```

Klucz nie jest zapisywany w obrazie (`.env` i sekrety są w `.dockerignore`). Zamiast `-e` można użyć `--env-file .env`.

## Użycie

1. Otwórz http://localhost:3000
2. Kliknij strefę przesyłania lub przeciągnij zdjęcie paragonu (PNG/JPEG, maks. 10 MB)
3. Kliknij „Rozpoznaj paragon” — tabela pozycji z automatyczną kategorią (do ręcznej korekty w wierszu), porównanie sumy pozycji z sumą paragonu oraz przycisk **Pobierz CSV** (średniki + UTF-8 BOM, gotowe do polskiego Excela)

Wersja konsolowa:

```bash
node scripts/extract-receipt.js ścieżka/do/paragonu.jpg
```

## Struktura

- `server.js` — serwer Express, endpoint `POST /api/paragon`
- `receiptSchema.js` — schema Zod (pola i kategorie paragonu), prompt ekstrakcji, normalizacja wyniku
- `public/index.html` — interfejs: upload, tabela z korektą kategorii, walidacja sum, eksport CSV
- `scripts/extract-receipt.js` — wersja konsolowa
- `examples/paragon-przyklad.png` — przykładowy paragon do testów
- `Dockerfile` — obraz `node:22-alpine`, wieloetapowy build, użytkownik nie-root
