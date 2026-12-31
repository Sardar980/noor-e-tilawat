# نورِ تلاوت | NOOR-E-TILAWAT

**قرآن، تلاوت، اذان اور روحانی رہنمائی**

A complete, production-ready Islamic Holy Quran, Audio Recitation, Urdu Translation & Tafseer, Adhan & Prayer Times, Qibla Compass, Hijri Calendar, and Daily Worship application for **Web (PWA)** and **Android (12–16, `com.sardarmobeen.nooretilawat`)**.

---

## Key Features

### Complete Holy Quran (100% Offline Text & Translations)
- **All 114 Surahs, 30 Paras (Juz), 6,236 Ayahs, and 604 Mushaf Pages** in verified Uthmani Arabic script (`quran-uthmani`).
- **4 Complete Bundled Translations:** Maulana Fateh Muhammad Jalandhry (Urdu), Maulana Muhammad Junagarhi (Urdu), Imam Ahmed Raza Khan *Kanz ul Iman* (Urdu), and Sahih International (English).
- **Authentic Tafseer:** Urdu *Tafsir Ibn Kathir* (45 key & Juz Amma Surahs bundled offline; all 114 Surahs available on-demand & IndexedDB cached), Urdu *Tafsir Bayan ul Quran* (Dr. Israr Ahmad), and English *Tafsir Ibn Kathir*.
- **Mushaf & Study Modes:** Arabic + Translation, Arabic Only, Translation Only, Continuous Mushaf Flow vs. Ayah-by-Ayah Cards, adjustable Arabic & Nastaleeq Urdu typography, Day Ivory & Night Emerald reading themes, Resume Reading, Multiple Bookmarks, Reading History, and Daily Reading Goal tracker.

### Verified Quran Audio & Offline Download Manager
- **12 Verified Reciters** including Haramain Imams (Abdul Rahman Al-Sudais, Saud Al-Shuraim, Maher Al-Muaiqly, Ali Al-Hudhaify), Mishary Rashid Alafasy, Saad Al-Ghamdi, **Qari Syed Sadaqat Ali (Pakistan)**, Abdul Basit Abdul Samad (Murattal & Mujawwad), Muhammad Siddiq Al-Minshawi, Mahmoud Khalil Al-Hussary, and Sudais & Shuraim with Urdu Audio.
- **Optional Urdu Translation Audio Chaining** after each Arabic Ayah (Dr. Farhat Hashmi & Shamshad Ali Khan).
- **11 Daily Surahs Bundled Offline** (Al-Fatihah, Yaseen, Ar-Rahman, Al-Waqiah, Al-Mulk, Al-Muzzammil, Al-Muddaththir, and the Four Quls) + selective IndexedDB download manager with progress, cancellation, and storage usage reporting.
- **Full Audio Controls:** Seek bar, playback speed (`0.75x–1.5x`), Repeat Ayah / Repeat Surah / Repeat Ayah Range, Resume from Last Position, and Media Session lock-screen/notification controls.

### Special Surahs & Daily Recitations
- Dedicated authentic section for Surah Ar-Rahman, Surah Yaseen, Surah Al-Mulk, Surah Al-Waqiah, Surah Al-Kahf, Surah Al-Muzzammil, Surah Al-Muddaththir, Surah Al-Baqarah, Ayat-ul-Kursi, Last Two Ayahs of Al-Baqarah, Four Quls, Manzil (33 Quranic passages), and Morning/Evening Quranic selections.

### Prayer Times, Adhan, Qibla & Hijri Calendar
- **On-Device Astronomical Prayer Times (`adhan`):** Fajr, Sunrise, Dhuhr, Asr (Hanafi / Shafi), Maghrib, Isha, Sehri/Imsak, Iftar, live countdown, daily & monthly timetables, GPS or manual city selection, and 9 calculation methods (Karachi, MWL, Umm al-Qura, ISNA, Egyptian, etc.).
- **Configurable Adhan Audio:** 4 verified offline Adhan recordings (Masjid al-Haram Makkah, Masjid an-Nabawi Madinah, Masjid Al-Aqsa, Mishary Alafasy), mute & volume controls, never auto-plays unexpectedly.
- **Qibla Compass:** Device orientation sensor integration, exact astronomical bearing & Haversine distance to the Kaaba, calibration instructions, manual city fallback, and honest hardware unavailability reporting.
- **Hijri & Ramadan Calendar:** Current Hijri & Gregorian dates, monthly calendar grid, moon-sighting offset (`-2` to `+2` days), Ramadan Sehri/Iftar times, Eid, Ashura, and Dhul Hijjah/Hajj dates.

### Additional Worship & Educational Tools
- **Digital Tasbeeh** with optional haptic vibration, 6 preset Dhikrs, and custom persistent counters.
- **Asma-ul-Husna:** All 99 Names of Allah with Arabic, transliteration, Urdu, and English meanings.
- **Morning & Evening Azkar & Masnoon Duas** with authentic Hadith/Quran citations.
- **Wudu & Salah Step-by-Step Educational Guide**, **Zakat Calculator** (with editable bullion rates and clear scholarly assumptions), **30-Day Ramadan Tracker**, **Authentic Daily Hadiths**, and **Islamic Knowledge** section.

### Optional User Accounts & Cloud Sync
- **Guest Mode by Default:** Zero account required to read or listen to the Quran.
- **Optional Supabase Auth & Cloud Sync:** Email/Password sign-up, login, password reset, and Google Sign-In support; RLS-protected cloud sync for bookmarks, last-read position, reading progress, goals, favorite reciters, Tasbeeh counters, Ramadan tracker, and preferences.
- **Local Backup & Restore:** Full JSON export and import anytime.

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 6, Vanilla CSS (Emerald/Gold/Ivory design system + SIL OFL Nastaleeq & Uthmani fonts)
- **Android Wrapper:** Capacitor 7 (`com.sardarmobeen.nooretilawat`, supporting Android 12–16)
- **Offline Storage:** LocalStorage + IndexedDB (`idb`)
- **Prayer & Qibla Math:** `adhan`
- **Optional Cloud Backend:** Supabase Auth & PostgreSQL (Row Level Security enabled on all `nt_*` tables)

---

## Setup & Build Instructions

### Prerequisites
- Node.js 20+ and npm
- Java 21 OpenJDK (`JAVA_HOME`)
- Android SDK (`ANDROID_HOME`, platform 35 / build-tools 35.0.0) for APK builds

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (Optional Cloud Sync)
Copy `.env.example` to `.env` and fill in your public Supabase URL and publishable key:
```bash
cp .env.example .env
```
> Only public/publishable keys belong in `.env`. Never place `service_role` or secret keys in frontend code.

### 3. Run Locally (Web Dev Server)
```bash
npm run dev
```

### 4. Build Production Web Bundle
```bash
npm run build
```

### 5. Build Signed Android Release APK
1. Sync built web assets into the Android project:
   ```bash
   npx cap sync android
   ```
2. Create `android/keystore.properties` (excluded from Git) pointing to your release keystore:
   ```properties
   storeFile=noor-e-tilawat-release.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=noor-e-tilawat
   keyPassword=YOUR_KEY_PASSWORD
   ```
3. Assemble the signed release APK:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   The signed APK will be output at:
   `android/app/build/outputs/apk/release/app-release.apk`

---

## Documentation
- [API, Content Sources & Licensing](docs/API_AND_SOURCES.md)
- [Testing & Verification Report](docs/TESTING_REPORT.md)
