# Testing & Verification Report — نورِ تلاوت | NOOR-E-TILAWAT (v1.1.0)

- **Build Version:** `1.1.0` (`versionCode: 2`)
- **Android Package ID:** `com.sardarmobeen.nooretilawat`
- **Signing Keystore:** Preserved existing release signing identity (`android/noor-e-tilawat-release.jks`)
- **APK File:** `android/app/build/outputs/apk/release/app-release.apk`
- **APK Size:** `101,369,749 bytes` (`96.67 MB`)
- **APK SHA-256:** `45abd20d192d9c26ece8e88b0904420a4a4203b96ce63b3be5b25b83a1ea0029`
- **APK Signature Verification (`apksigner`):** Verified (`v1 JAR: true`, `v2 APK Signature Scheme: true`, 1 signer)
- **Android SDK Compatibility:** `minSdkVersion: 23`, `compileSdkVersion: 35`, `targetSdkVersion: 35` (Android 12–16 supported)

---

## v1.1.0 Verification Matrix (`PASS` / `FAIL` / `NOT TESTED`)

| # | Feature / Requirement | Status | Verification Evidence |
| :-: | :--- | :-: | :--- |
| 1 | Prominent MANZIL / منزل on Home + Dedicated Screen | **PASS** | Verified prominent 3D Manzil card on Home + dedicated 7-Manzil navigation screen + Quran Manzil tab. |
| 2 | All 7 Verified Manzil Divisions | **PASS** | Cross-verified against bundled `quran-uthmani.json` (`114 Surahs`, `6,236 Ayahs`, Manzils 1–7); opened Manzil 5 (Surahs 26–36) cleanly in reader. |
| 3 | 114 Surahs & 30 Paras | **PASS** | Verified 114 Surah cards, 30 Para cards, 604 Pages, Uthmani Arabic, 3 Urdu translations + English, and Urdu Tafseer. |
| 4 | Upgraded Islamic 3D Glassmorphic Design & Themes | **PASS** | Visually confirmed subtle 8-pointed star geometric pattern, emerald/dark-teal/gold/cream Day & Night palettes, calm uncluttered Mushaf canvas. |
| 5 | Premium Brand Footer | **PASS** | Verified `"Designed & Developed by Sardar Mobeen"` and `"MOBEEN DIGITAL SOLUTIONS"` with 3D gold treatment on Home, Audio, Tools Hub, and Settings (absent from Quran Mushaf reading canvas). |
| 6 | Adhan Home Section, Preview & Per-Prayer Alerts | **PASS** | Verified 5 daily prayer times + Adhan preview on Home and in Adhan Settings; per-prayer toggles, mute/volume controls, and honest notification status disclosure. |
| 7 | Quran Audio & Multiple Verified Reciters | **PASS** | Verified Home Audio spotlight + Audio page with 12 verified reciters (Makkah, Madinah, Pakistan, Kuwait, Egypt), Surah/Ayah playback, and reciter switching cleanly separated from Adhan audio. |
| 8 | Hanafi vs. Shafi’i Asr Calculation | **PASS** | Explained 2× vs. 1× shadow rules clearly; verified toggling Hanafi ↔ Shafi’i updates Asr time astronomically. |
| 9 | Optional Community Preference (`Sunni`, `Deobandi`, `Sunni Barelvi`) | **PASS** | Verified selector saves independently with clear informational disclaimer and does NOT alter astronomical prayer calculation formulas. |
| 10 | Automatic Location, International Cities, Local Time & IANA Timezones | **PASS** | Verified live ticking local clock, day/date, IANA timezone (`Asia/Karachi` → `Europe/London`), and live prayer-time recalculation across 29 international cities; GPS + Nominatim reverse-geocode integrated. |
| 11 | Live Weather (`°C` / `°F`) & Graceful Unavailable State | **PASS** | Verified live Open-Meteo weather (`15°C Partly Cloudy` → toggled to `60°F`) AND aborted-network test confirming `"Live weather currently unavailable."` with zero fabricated numbers. |
| 12 | Browser Back & In-App Back Navigation | **PASS** | Verified `page.go_back()` cleanly restored `Manzil 5 Reader → 7-Manzil Screen → Home`, and in-app Back from Prayer Settings restored previous view with zero loops or blank screens. |
| 13 | Guest Mode & Email/Password Auth (Google Sign-In Removed) | **PASS** | Verified Google Sign-In completely removed; Guest Mode, Email/Password Sign In/Sign Up/Password Reset, and Supabase RLS (`HTTP 401` on anon) verified. |
| 14 | Responsive Desktop & Mobile Layouts | **PASS** | Verified `1366×900` desktop & `390×844` mobile screenshots with `0` uncaught console/page errors. |
| 15 | Production Web Build (`tsc -b && vite build`) | **PASS** | Succeeded with zero TypeScript or Vite bundling errors. |
| 16 | Signed Android Release APK (`v1.1.0`, `versionCode 2`) | **PASS** | Built `96.67 MB` APK preserving existing keystore; verified v1+v2 signature via `apksigner` and badging via `aapt2`. |
| 17 | Vercel Production Deployment (`https://noor-e-tilawat.vercel.app`) | **PASS** | Deployed updated `v1.1.0` bundle and verified HTTP `200 OK` on live production URL. |
| 18 | Physical Android Handset Back Gesture, GPS Hardware & Background Adhan Notifications | **NOT TESTED** | No physical Android 12–16 device or KVM emulator is attached to this Linux sandbox; `@capacitor/app` backButton listener, `@capacitor/local-notifications` scheduling, and geolocation handlers are implemented and compiled into the signed APK for on-device verification. |
