# API, Content Sources & Licensing Documentation — Noor-e-Tilawat

Every Quranic text, translation, Tafseer, audio recording, font, and astronomical calculation integrated into **نورِ تلاوت | NOOR-E-TILAWAT** comes from verifiable, reputable Islamic & open-source providers. No Quranic verses, translations, Hadiths, or Tafseer passages were fabricated or AI-generated.

---

## 1. Holy Quran Arabic Text (Uthmani Script)
- **Provider:** AlQuran.cloud API (sourced from Tanzil.net Quran Text)
- **Edition Identifier:** `quran-uthmani`
- **Verification:** Complete 114 Surahs, 6,236 Ayahs, 30 Paras (Juz), 604 Mushaf pages, exact Ruku, Manzil, and Sajda markers verified during build ingestion.
- **Bundling:** Stored locally at `public/data/quran-uthmani.json` and `public/data/quran-meta.json` for 100% offline reading.

## 2. Authentic Urdu & English Translations
- **Provider:** AlQuran.cloud API
- **Bundled Offline Editions (all 6,236 Ayahs verified):**
  1. `ur.jalandhry` — **Maulana Fateh Muhammad Jalandhry** (Urdu)
  2. `ur.junagarhi` — **Maulana Muhammad Junagarhi** (Urdu)
  3. `ur.kanzuliman` — **Imam Ahmed Raza Khan — Kanz ul Iman** (Urdu)
  4. `en.sahih` — **Sahih International** (English)
- **Files:** `public/data/trans-ur-jalandhry.json`, `public/data/trans-ur-junagarhi.json`, `public/data/trans-ur-kanzuliman.json`, `public/data/trans-en-sahih.json`.

## 3. Authentic Urdu & English Tafseer
- **Provider:** Open-source Quran.com Tafsir mirror (`github.com/spa5k/tafsir_api`) served via jsDelivr CDN (`https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/`).
- **Integrated Editions:**
  1. `ur-tafseer-ibn-e-kaseer` — **Tafsir Ibn Kathir (Urdu)** — 45 core & Juz Amma Surahs (`1, 18, 36, 55, 56, 67, 73, 74, 78–114`) bundled offline in `public/data/tafsir/ur-ibn-kathir-core.json`; remaining Surahs fetched on demand and cached in IndexedDB.
  2. `ur-tafsir-bayan-ul-quran` — **Tafsir Bayan ul Quran — Dr. Israr Ahmad (Urdu)** — fetched on demand and cached in IndexedDB.
  3. `en-tafisr-ibn-kathir` — **Tafsir Ibn Kathir Abridged (English)** — fetched on demand and cached in IndexedDB.

## 4. Verified Quran Audio Reciters
Every audio URL was HTTP-verified (`200 OK`, `audio/mpeg`) prior to integration:

| Reciter | Origin | Playback Mode | Verified Source |
| :--- | :--- | :--- | :--- |
| Mishary Rashid Alafasy | Kuwait | Ayah-by-Ayah + Full Surah (+ 11 Daily Surahs bundled offline) | EveryAyah.com & QuranicAudio.com |
| Abdul Rahman Al-Sudais | Makkah (Masjid al-Haram) | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| Saud Al-Shuraim | Makkah (Masjid al-Haram) | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| Maher Al-Muaiqly | Makkah (Masjid al-Haram) | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| Ali Al-Hudhaify | Madinah (Masjid an-Nabawi) | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| Saad Al-Ghamdi | Madinah / Saudi Arabia | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| **Qari Syed Sadaqat Ali** | **Pakistan** | Full Surah (all 114 Surahs) | QuranicAudio.com (`sadaqat_ali`) |
| Abdul Basit Abdul Samad (Murattal) | Egypt | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| Abdul Basit Abdul Samad (Mujawwad) | Egypt | Ayah-by-Ayah | EveryAyah.com |
| Muhammad Siddiq Al-Minshawi | Egypt | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| Mahmoud Khalil Al-Hussary | Egypt | Ayah-by-Ayah + Full Surah | EveryAyah.com & QuranicAudio.com |
| Sudais & Shuraim + Urdu Audio | Makkah + Urdu | Full Surah | QuranicAudio.com |
| **Dr. Farhat Hashmi** (Urdu Translation Audio) | **Pakistan** | Ayah-by-Ayah Urdu Audio Chaining | EveryAyah.com |
| **Shamshad Ali Khan** (Urdu Translation Audio) | **Pakistan** | Ayah-by-Ayah Urdu Audio Chaining | EveryAyah.com |

## 5. Verified Adhan Audio Recordings (Bundled Offline)
- **Provider:** AlAdhan.com CDN (`https://cdn.aladhan.com/audio/adhans/`)
- **Bundled Offline Tracks:**
  - `public/audio/adhan/adhan-makkah.mp3` (Masjid al-Haram, Makkah)
  - `public/audio/adhan/adhan-madinah.mp3` (Masjid an-Nabawi, Madinah)
  - `public/audio/adhan/adhan-aqsa.mp3` (Masjid Al-Aqsa)
  - `public/audio/adhan/adhan-alafasy.mp3` (Mishary Rashid Alafasy)

## 6. Prayer Times, Qibla & Hijri Calendar
- **Prayer & Qibla Calculation Engine:** `adhan` (MIT License) — pure on-device astronomical calculation supporting University of Islamic Sciences Karachi, Muslim World League, Umm al-Qura, ISNA, Egyptian, Dubai, Kuwait, Qatar, and Moonsighting Committee methods + Hanafi & Shafi Asr shadow calculations. Works 100% offline.
- **Hijri Calendar:** Built-in `Intl.DateTimeFormat` (`islamic-umalqura`) with algorithmic fallback and manual moon-sighting offset (`-2` to `+2` days).

## 7. Open-License Fonts (Bundled Offline)
All bundled fonts are licensed under the **SIL Open Font License 1.1 (OFL-1.1)** from Google Fonts:
- `NotoNastaliqUrdu-Variable.ttf` — Authentic Nastaleeq typography for Urdu translations, Tafseer, and UI.
- `AmiriQuran-Regular.ttf` — Classical Quranic Naskh script.
- `ScheherazadeNew-Regular.ttf` & `ScheherazadeNew-Bold.ttf` — High-legibility Arabic Uthmani script.

## 8. Curated Duas, Azkar, Hadiths & Educational Guides
- Every Hadith and Masnoon Dua displays its exact canonical source (e.g., *Sahih al-Bukhari*, *Sahih Muslim*, *Sunan Abi Dawud*, *Jami` at-Tirmidhi*, or *Quran Surah:Ayah*).
- Educational sections (Wudu Guide, Salah Guide, Zakat Calculator, Islamic Knowledge) are explicitly labeled as educational references and clearly separated from direct Quranic and Hadith text.

## 9. Optional User Accounts & Cloud Sync
- **Provider:** Supabase Auth + PostgreSQL (with strict Row Level Security on `nt_user_state`, `nt_bookmarks`, `nt_reading_history`, `nt_tasbeeh_counters`).
- **Frontend Security:** Only `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_PUBLISHABLE_KEY` are exposed to the client; `anon` access to `nt_*` tables is revoked, and `authenticated` users can only read/write rows matching `(select auth.uid()) = user_id`.
- **Guest Mode:** Full offline & online Quran, audio, prayer, Qibla, Tasbeeh, and bookmark functionality operates without an account.
