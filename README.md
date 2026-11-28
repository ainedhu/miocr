# Mistral OCR — obraz na tekst

Minimalna aplikacja webowa, która przesyła obrazki i zwraca rozpoznany tekst za pomocą API Mistral (model **`mistral-ocr-latest`**) i oficjalnego SDK TypeScript (`@mistralai/mistralai`).

Klucz `MISTRAL_API_KEY` jest używany wyłącznie po stronie serwera (`server.js`) — nigdy nie trafia do przeglądarki.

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

Alternatywnie, bez pliku `.env`:

```bash
MISTRAL_API_KEY=twój-klucz npm start
```

## Użycie

1. Otwórz http://localhost:3000
2. Kliknij strefę przesyłania lub przeciągnij obraz (PNG, JPEG itd., maks. 10 MB)
3. Kliknij „Rozpoznaj tekst” — wynik w formacie Markdown pojawi się poniżej

## Struktura

- `server.js` — serwer Express z endpointem `POST /api/ocr` (wywołuje `client.ocr.process` z SDK Mistral)
- `public/index.html` — prosty interfejs do przesyłania obrazów
- `.env.example` — wzór pliku z kluczem API
