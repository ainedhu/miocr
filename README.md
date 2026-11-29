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

### OpenMediaVault bez dostępu do terminala

**Wariant zalecany — build prosto z GitHuba** (NAS pobiera repo sam podczas budowania obrazu, bez ZIP i Samby):

1. **Usługi → Compose**: jeśli plugin pyta o „Compose files” shared folder, wybierz istniejący folder udostępniony
2. **Dodaj** nową usługę, wklej zawartość [`docker-compose.omv.yml`](docker-compose.omv.yml) z repo i wklej klucz API w `MISTRAL_API_KEY`
3. Kliknij **Up** — Docker sam pobierze kod (archiwum tar.gz przez czysty HTTP — nie wymaga gita na NAS-ie), a definicja obrazu jest osadzona w compose (`dockerfile_inline`); aplikacja pod `http://IP-NAS:3000`
4. Aktualizacja: w Compose kliknij **Down**, potem **Up**. Linijka `pull_policy: build` w compose wymusza przebudowę obrazu przy każdym **Up** — compose pobiera wtedy najnowsze `main`. Bez tej linijki **Up** pomija budowę, jeśli obraz już istnieje (dlatego aktualizacja mogła wcześniej nie przynosić zmian)

Uwaga: linijka „pull access denied for miocr-api” w logach to nieszkodliwy szum — compose najpierw sprawdza Docker Hub, nie znajduje tam obrazu i przechodzi do budowy lokalnej.

Wymaga docker compose v2.17+ (dockerfile_inline) i BuildKit — tak jak w omv-extras. Gdyby plugin zgłaszał błąd składni `dockerfile_inline` albo błąd kontekstu, użyj wariantu awaryjnego:

**Wariant awaryjny — ZIP + Samba:**

1. Pobierz kod: [main.zip](https://github.com/ainedhu/miocr/archive/refs/heads/main.zip)
2. Rozpakuj ZIP i wrzuć folder (zawiera `Dockerfile`) na udział Samba/FTP NAS-a, np. do `docker/miocr` (możesz zmienić nazwę z `miocr-main` na `miocr`)
3. Odczytaj pełną ścieżkę udziału: **Przechowywanie → Udostępnione foldery** → edytuj udział → pole „Ścieżka bezwzględna” (np. `/srv/dev-disk-by-uuid-xxxx/shares/docker`) — folder kodu to ta ścieżka + podfolder
4. W compose zamień `build:` na tę ścieżkę (np. `build: /srv/dev-disk-by-uuid-xxxx/shares/docker/miocr`), reszta bez zmian

## Użycie

1. Otwórz http://localhost:3000
2. Kliknij strefę przesyłania lub przeciągnij zdjęcie paragonu (PNG/JPEG, maks. 10 MB)
3. Kliknij „Rozpoznaj paragon”. Następnie możesz:
   - **edytować dane paragonu** — data i sklep to pola nad tabelą; w sekcji „Pozycje z paragonu (edytowalne)” (rozwijanej) poprawisz produkt, kategorię, ilość i cenę za sztukę, a kolumna „cena × ilość” i sumy przeliczają się na żywo
   - **skopiować podsumowanie do schowka** — główny wynik to tabela per kategoria w formacie arkusza: `data | nazwa sklepu | kwota | kategoria` (brak sklepu → „brak”). Przycisk **Kopiuj do schowka** wkleja te wiersze jako TSV — jeden wiersz na kategorię z niezerową kwotą — wystarczy Ctrl+V w arkuszu kalkulacyjnym

Wersja konsolowa:

```bash
node scripts/extract-receipt.js ścieżka/do/paragonu.jpg
```

## Struktura

- `server.js` — serwer Express, endpoint `POST /api/paragon`
- `receiptSchema.js` — schema Zod (pola i kategorie paragonu), prompt ekstrakcji, normalizacja wyniku
- `public/index.html` — interfejs: upload, edytowalne dane paragonu, podsumowanie per kategoria, eksport do schowka (TSV)
- `scripts/extract-receipt.js` — wersja konsolowa
- `examples/paragon-przyklad.png` — przykładowy paragon do testów
- `Dockerfile` — obraz `node:22-alpine`, wieloetapowy build, użytkownik nie-root
