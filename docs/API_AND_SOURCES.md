# Noor-e-Tilawat — Verified APIs, Mushaf Layout, Audio & Content Sources (v1.2.0)

All Quranic text, 15-line Madinah Mushaf layout boundaries, Urdu translations, Tafseer, audio recitations, Adhan recordings, weather, and astronomical calculations in **نورِ تلاوت | NOOR-E-TILAWAT** come from verifiable, trustworthy sources. No Quranic text, translation, Tafseer, reciter affiliation, or weather measurement is ever fabricated.

## 1. Authentic 15-Line Madinah Mushaf Layout (v1.2.0)
- **Dataset:** `public/data/mushaf-15line.json` (2.08 MB uncompressed, bundled offline in web & Android APK)
- **Provider:** King Fahd Glorious Quran Printing Complex (KFGQPC) 15-Line Madinah Mushaf layout metadata via **Quran.com API v4** (`https://api.quran.com/api/v4/verses/by_page/{1..604}?words=true&word_fields=text_uthmani,line_number,char_type_name`)
- **Cross-Verification:** Independently verified upon ingestion across **604 pages, 114 Surahs, 30 Paras/Juz, 7 Manzils, and 6,236 Ayahs** preserving exact line numbers (1–15), Surah header boundaries, and Bismillah lines.

## 2. Holy Quran Arabic Text & Structural Metadata
- **Provider:** Tanzil.net / AlQuran.cloud (`quran-uthmani`)
- **Offline Files:** `public/data/quran-uthmani.json`, `public/data/quran-meta.json`
- **Coverage:** 114 Surahs, 30 Paras/Juz, 7 Classical Manzils, 604 Pages, 6,236 Ayahs.

## 3. Urdu & English Translations (Bundled Offline)
- `ur.jalandhry` — Maulana Fateh Muhammad Jalandhry (Urdu)
- `ur.junagarhi` — Maulana Muhammad Junagarhi (Urdu)
- `ur.kanzuliman` — Imam Ahmed Raza Khan, Kanz ul Iman (Urdu)
- `en.sahih` — Sahih International (English)

## 4. Authentic Tafseer Sources
- **Bundled Offline (45 Core Surahs):** `public/data/tafsir/ur-ibn-kathir-core.json` — Tafsir Ibn Kathir (Urdu)
- **On-Demand + IndexedDB Cached (All 114 Surahs):**
  - `ur-tafseer-ibn-e-kaseer` — Tafsir Ibn Kathir (Urdu)
  - `ur-tafsir-bayan-ul-quran` — Tafsir Bayan ul Quran by Dr. Israr Ahmad (Urdu)
  - `en-tafisr-ibn-kathir` — Tafsir Ibn Kathir Abridged (English)
  - Delivered via open-source `spa5k/tafsir_api` on jsDelivr CDN (`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/...`).

## 5. Quran Audio Reciters — Rooh-e-Quran (25 Qaris + 2 Urdu Audio)
Every reciter stream was independently verified (`HTTP 200 OK`, `audio/mpeg`) from authorized public Quran audio archives:
- **EveryAyah.com** (`https://everyayah.com/data/...`) — Ayah-by-Ayah MP3 recitation & Ayah-by-Ayah Urdu translation audio (Dr. Farhat Hashmi, Shamshad Ali Khan).
- **QuranicAudio.com** (`https://download.quranicaudio.com/quran/...`) — Complete 114-Surah recitations including Qari Syed Sadaqat Ali, Qari Shakir Qasmi, Sudais & Shuraim with Urdu, Abdul Bari Al-Thubaity, Sudais, Shuraim, Maher, Al-Juhany, Hudhaify, Alafasy, Abdul Basit, Minshawi, Hussary, Ghamdi, Idris Abkar.
- **MP3Quran.net** (`https://cdn.mp3quran.net/audio/...`) — Complete 114-Surah recitations including Yasser Al-Dosari, Bandar Baleelah, Salah Al-Budair, Abdul Mohsen Al-Qasim, Muhammad Ayyub, Nasser Al-Qatami, Abu Bakr Al-Shatri, Fares Abbad, Hani Ar-Rifai.
- **Bundled Offline Daily Surahs (Alafasy):** 11 Surahs (`001, 036, 055, 056, 067, 073, 074, 109, 112, 113, 114`) stored in `public/audio/surahs/`.
- **YouTube Reference Links Policy:** Supplied YouTube links (`https://youtu.be/3Wcp094o2EE`, `https://youtu.be/tQHAwV9B8hQ`, `https://youtu.be/EOy77foLSEU`) are presented strictly as external YouTube listening links (`target="_blank" rel="noopener noreferrer"`). Noor-e-Tilawat never rips, downloads, or redistributes YouTube audio.

## 6. Adhan Audio (Bundled Offline)
- Makkah (Masjid al-Haram), Madinah (Masjid an-Nabawi), Al-Aqsa, and Mishary Alafasy Adhans sourced from AlAdhan.com archive and bundled under `public/audio/adhan/`. Kept strictly separate from Quran recitation playback.

## 7. Astronomical Prayer Times, Qibla, Weather & Fonts
- **Prayer Times & Qibla:** `adhan` npm library (astronomical formulas with Hanafi / Shafi'i Asr calculation and international calculation methods).
- **Weather & Geolocation:** Open-Meteo Forecast API (`https://api.open-meteo.com`) + OpenStreetMap Nominatim reverse geocoding (with honest unavailable/offline fallback states).
- **Typography:** Noto Nastaliq Urdu, Amiri Quran, and Scheherazade New under the SIL Open Font License (OFL 1.1), bundled under `public/fonts/`.
