# Mistral OCR — paragon na tabelę (wersja lokalna)

Aplikacja webowa zamieniająca zdjęcie paragonu na tabelę pozycji: **produkt, kategoria, ilość, cena za sztukę, cena × ilość**.

Ta gałąź dodaje ekstrakcję **w pełni lokalną przez Ollamę** — structured outputs z tą samą schemą Zod co wersja chmurowa, bez klucza API i bez wysyłania paragonów do chmury.

> Wersja oparta na API Mistral (`mistral-ocr-latest`) jest na gałęzi [`main`](https://github.com/ainedhu/miocr/tree/main) — zwykle dokładniejsza na drobnym druku i szybsza.

## Dostawcy ekstrakcji

Zmienna `OCR_PROVIDER` wybiera silnik:

| Wartość | Silnik | Wymaga |
|---|---|---|
| `local` | Ollama (np. `qwen2.5vl:7b`, `pixtral:12b`) | Ollama, ~6–8 GB RAM na model |
| `mistral` | API Mistral, `mistral-ocr-latest` | `MISTRAL_API_KEY` |

## Wariant A: OpenMediaVault (Compose) — zalecany na NAS

1. Sklonuj repo na dysk danych NAS:

```bash
mkdir -p /srv/dev-disk-by-uuid-UZUPEŁNIJ/appdata
git clone https://github.com/ainedhu/miocr.git /srv/dev-disk-by-uuid-UZUPEŁNIJ/miocr
cd /srv/dev-disk-by-uuid-UZUPEŁNIJ/miocr
git checkout vibe/local-model
```

2. W OMV: **Usługi → Compose → Dodaj**, wklej zawartość pliku [`docker-compose.omv.yml`](docker-compose.omv.yml) z repo (popraw dwie ścieżki `UZUPEŁNIJ`: folder `appdata` i folder repo).

3. Kliknij **Up**. Kontener pomocniczy `ollama-init` sam pobierze model (~6 GB, postęp w logach `miocr-ollama-init`), potem appka działa pod **http://IP-NAS:3000**.

Wydajność na Intel N305 (inferencja CPU — oficjalna Ollama nie wspiera Intel iGPU): 7B w Q4 to ok. 2–6 tok/s, czyli 1–3 min na paragon. Przy 30–40 paragonach miesięcznie akceptowalne; pierwszy paragon po starcie trwa dłużej (ładowanie modelu do RAM). RAM 8 GB → użyj `qwen2.5vl:3b` (ustaw `OLLAMA_MODEL` w compose).

## Wariant B: Ollama natywnie + npm

```bash
ollama pull qwen2.5vl:7b
git clone https://github.com/ainedhu/miocr.git && cd miocr
git checkout vibe/local-model
npm install
OCR_PROVIDER=local npm start
```

## Wariant C: Docker bez compose

```bash
docker run -d --name ollama -v ollama:/root/.ollama --restart unless-stopped ollama/ollama:latest
docker exec -it ollama ollama pull qwen2.5vl:7b
docker build -t miocr .
docker run -d --name miocr --restart unless-stopped -p 3000:3000 \
  -e OCR_PROVIDER=local -e OLLAMA_URL=http://HOST_IP:11434 miocr
```

(`HOST_IP` = adres NAS; `--network host` zamiast `-p` też zadziała)

## Użycie

Identyczne jak w wersji API: upload zdjęcia → tabela z kategorią do korekty, walidacja sum, eksport CSV. Wersja konsolowa:

```bash
node scripts/extract-receipt-local.js ścieżka/do/paragonu.jpg
```

## Struktura (ponad wersję z `main`)

- `localProvider.js` — dostawca lokalny: Ollama `/api/chat`, `format` = JSON schema z schemy Zod
- `scripts/extract-receipt-local.js` — konsolowa ekstrakcja lokalna
- `docker-compose.omv.yml` — konfiguracja pod plugin Compose OpenMediaVault
- `receiptSchema.js` — dodatkowo wspólna normalizacja wyniku (kategorie, walidacja sum)
