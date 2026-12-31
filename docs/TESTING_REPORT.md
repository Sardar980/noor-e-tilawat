# Testing & Verification Report — نورِ تلاوت | NOOR-E-TILAWAT

- **Build Version:** `1.0.0` (`versionCode: 1`)
- **Android Package ID:** `com.sardarmobeen.nooretilawat`
- **APK File:** `android/app/build/outputs/apk/release/app-release.apk`
- **APK Size:** `101,352,521 bytes` (`96.66 MB`)
- **APK SHA-256:** `c8cbe4767c230167f5e530593715ec2ed6cc53ab39280c8385c1664920cbd939`
- **APK Signature Verification (`apksigner`):** Verified (`v1 JAR: true`, `v2 APK Signature Scheme: true`, 1 signer)
- **Android SDK Compatibility:** `minSdkVersion: 23`, `compileSdkVersion: 35`, `targetSdkVersion: 35` (supports Android 12 API 31 through Android 16 API 36)
- **Test Environment:** Automated Playwright Chromium (Desktop `1366×900` + Mobile `390×844`), Vite Production Preview (`tsc -b && vite build`), Capacitor 7 + Gradle 8.7.2 Release Build, Supabase REST & RLS verification, Vercel Production HTTP verification.

---

## Automated & Build Verification Matrix

| # | Acceptance Criterion | Status | Verification Details |
| :-: | :--- | :-: | :--- |
| 1 | All 114 Surahs accessible | **PASS** | Verified 114 Surah cards rendered from offline `quran-meta.json` & `quran-uthmani.json` (6,236 Ayahs verified). |
| 2 | All 30 Paras / Juz accessible | **PASS** | Verified all 30 Para/Juz cards with exact start/end Surah:Ayah & page ranges. |
| 3 | Quran navigation & Surah search | **PASS** | Searching "Yaseen" surfaced Surah 36; Surah, Para, Page (1–604), Ayah jump, and Prev/Next navigation verified. |
| 4 | Resume Reading after close/reopen | **PASS** | Saved Surah 36 Ayah 2, reloaded browser completely, verified Home Resume Card restored `36. Yaseen — Last read at Ayah 2`. |
| 5 | Arabic Uthmani & Urdu RTL display | **PASS** | Verified Uthmani Arabic (`Amiri Quran` / `Scheherazade New`) and Nastaleeq Urdu (`Noto Nastaliq Urdu` OFL) RTL rendering in screenshots. |
| 6 | Translation visibility toggle | **PASS** | Toggled `Arabic + Translation` → `Arabic Only` (confirmed `.ayah-translation-text` hidden) → restored cleanly. |
| 7 | Offline Urdu Tafseer | **PASS** | Opened Tafsir Ibn Kathir (Urdu) on Surah 36:1 from bundled 45-Surah offline core; visual Nastaleeq screenshot verified. |
| 8 | Reciter selection changes audio source | **PASS** | All 12 verified reciters rendered; switching from Mishary Alafasy to Pakistani Qari Syed Sadaqat Ali updated active player & source. |
| 9 | Audio play & pause | **PASS** | Played bundled offline Alafasy Surah Al-Fatihah MP3 (`0:51`) and verified active playback state & persistent mini-player. |
| 10 | Adhan audio works when configured | **PASS** | Triggered user-initiated preview of bundled Masjid al-Haram Makkah Adhan; played and stopped cleanly; auto-play disabled by default. |
| 11 | Prayer time calculations valid | **PASS** | Computed exact Lahore PKT times (Fajr 05:35 AM, Sunrise 07:02 AM, Dhuhr 12:06 PM, Asr 03:32 PM, Maghrib 05:09 PM, Isha 06:36 PM) + live countdown. |
| 12 | Qibla bearing, distance & sensor honesty | **PASS** | Computed exact Lahore Qibla bearing `260.4°` & distance `3,598 km` to Holy Kaaba; never fabricated magnetometer readings without hardware permission. |
| 13 | Hijri Calendar & moon-sighting offset | **PASS** | Rendered `22 Rajab 1448 AH`; clicking `+1d` updated cleanly to `23 Rajab 1448 AH` across calendar grid & header. |
| 14 | Tasbeeh counter works & persists | **PASS** | Incremented counter 3 times, reloaded browser completely, confirmed count `3` persisted. |
| 15 | Bookmarks persist | **PASS** | Bookmarked `Yaseen 36:2`, reloaded browser, verified bookmark remained in Bookmarks & History view. |
| 16 | Asma-ul-Husna (99 Names) & Special Surahs | **PASS** | Verified all 99 Names rendered with Arabic, Urdu & English meanings; all 14 Special Selections linked to verified verse ranges. |
| 17 | Guest Mode & Optional Account UI | **PASS** | Verified full app works in Guest Mode with zero registration; Email/Password Sign Up, Sign In, Password Reset, and Google Sign-In UI verified. |
| 18 | Supabase Database RLS Security | **PASS** | Unauthenticated `anon` REST query to `nt_user_state` properly rejected (`HTTP 401`); Supabase Security Advisor returned 0 warnings on `nt_*` tables. |
| 19 | Responsive Mobile & Zero Console Errors | **PASS** | Verified `390×844` mobile layout & 5-tab bottom navigation; `0` uncaught page/console errors across entire E2E run. |
| 20 | Production Web Build (`tsc -b && vite build`) | **PASS** | Succeeded with zero TypeScript or bundler errors. |
| 21 | Signed Android Release APK (`assembleRelease`) | **PASS** | Built `app-release.apk` (`96.66 MB`), verified v1+v2 signature via `apksigner` and package badging via `aapt2`. |
| 22 | Vercel Production Deployment | **PASS** | Deployed to Vercel production and verified HTTP 200 live response. |
| 23 | Physical Android Device / Emulator Install | **NOT TESTED** | No physical Android handset or KVM-enabled Android emulator is attached to this cloud Linux sandbox; APK installation & manifest compatibility were verified statically via `aapt2` and `apksigner`. |
| 24 | Live Magnetometer Hardware & Android Lock-Screen Background Audio | **NOT TESTED** | Requires physical Android 12–16 handset with magnetometer sensor and system lock-screen media controls. MediaSession API & Android permissions are implemented and ready for on-device testing. |
| 25 | Live Google OAuth End-to-End Sign-In Flow | **NOT TESTED** | Google Sign-In button invokes `supabase.auth.signInWithOAuth({ provider: 'google' })`; requires configuring Google OAuth Client ID/Secret & redirect URLs in the Supabase Auth dashboard for production domains. |

---

## Honest Notes & Configuration Remaining for Production Owners
1. **Google OAuth Provider:** Email/password authentication and RLS-protected cloud sync are live on Supabase (`ecuzkxkprmjhkesczccp`). To activate the "Continue with Google" button in production, enable the Google provider in the Supabase Dashboard (`Authentication → Providers → Google`) and add your Vercel production URL to `Redirect URLs`.
2. **APK Size Breakdown (96.66 MB — Zero Fake Assets):**
   - Complete Uthmani Quran + 4 complete translations + 45-Surah Urdu Tafsir Ibn Kathir + 4 SIL OFL fonts + branding/icons/splash screens
   - 4 verified offline Adhan MP3 recordings (`15.2 MB`)
   - 11 verified offline Daily Surah MP3 recitations by Mishary Rashid Alafasy (`56.4 MB`)
   - Capacitor 7 + AndroidX native runtime & resources
   - Users can selectively download additional Surahs from any of the 12 verified reciters in the Download Manager.
