# Apps Script Backend — Katalog Training 2026

Backend = Google Apps Script yang **nempel (bound)** di spreadsheet DB. Menyediakan
endpoint `/exec` untuk Next.js: `GET` mengambil data, `POST` menerima upload `.xlsx`,
mengonversi via Drive, mem-parse, dan menulis ke sheet `DATA` / `PROGRESS`.

## File
| File | Isi |
|------|-----|
| `Code.gs` | **SATU FILE** — semua logika: `doGet`/`doPost`, konversi Drive, parser PLAN & MONITORING, normalisasi, upsert `DATA`/`PROGRESS`, arsip `RAW_*`, `IMPORT_LOG` |
| `appsscript.json` | manifest (V8, Advanced Drive Service, web app, scopes) |

## Setup (sekali)

1. **Buat spreadsheet Google kosong** (ini jadi DB). Sheet `DATA`/`PROGRESS`/`IMPORT_LOG` dibuat otomatis saat upload pertama — tak perlu bikin tab manual.
2. **Extensions → Apps Script**. Editor terbuka, script sudah bound ke spreadsheet.
3. **Timpa isi `Code.gs`** default dengan `Code.gs` di folder ini (copy-paste semua).
   Lalu `appsscript.json`: Project Settings → centang "Show appsscript.json in editor" → timpa isinya.
4. **Services (＋) → Drive API** → tambahkan (symbol `Drive`). Wajib untuk konversi xlsx.
5. **Project Settings → Script Properties → Add**:
   `UPLOAD_TOKEN` = `<string rahasia bebas>` (samakan dgn `APPS_SCRIPT_TOKEN` di Next.js).
6. **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Deploy → izinkan scope → **salin URL `…/exec`**.
7. Di `fe/.env.local`:
   ```
   APPS_SCRIPT_URL=<URL /exec tadi>
   APPS_SCRIPT_TOKEN=<UPLOAD_TOKEN yang sama>
   ```
8. Restart `npm run dev`. Pill di Overview berubah jadi **"Live (Google Sheets)"**.

## Kontrak API

**GET** `…/exec?action=data&token=XXX`
```json
{ "data": [ {…training…} ], "progress": [ {"month","deptCode","progress"} ], "meta": {} }
```

**POST** `…/exec`  (body JSON)
```json
{ "token": "XXX", "filename": "1. January 2026 - Training Monitoring.xlsx",
  "contentBase64": "<xlsx base64>" }
```
Respon:
```json
{ "ok": true, "fileType": "MONITORING", "month": "Jan",
  "rowsParsed": 123, "matched": 40, "inserted": 83, "unmatched": 83, "total": 980 }
```

> Next.js tidak memanggil `/exec` langsung dari browser — selalu lewat
> `app/api/import/route.ts` supaya `UPLOAD_TOKEN` tetap di server.

## Keamanan
Web App "Anyone" = endpoint publik. Token wajib di tiap request; tanpa token
yang cocok, `doGet`/`doPost` menolak. Jangan commit `.env.local`.

## Uji cepat setelah deploy
- Ping: buka `…/exec?action=ping&token=XXX` di browser → `{"ok":true,"pong":true}`.
- Upload: dari halaman `/upload` di web, pilih file `.xlsx` → cek sheet `DATA`
  bertambah + sheet `RAW_<stamp>` muncul + baris di `IMPORT_LOG`.
