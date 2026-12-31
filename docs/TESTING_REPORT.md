# Noor-e-Tilawat v1.2.1 — Comprehensive Testing Report

**Version:** `1.2.1` (`versionCode 4`)  
**Package:** `com.sardarmobeen.nooretilawat`  
**Test Environment:** Headless Chromium (Playwright Desktop `1280×860` & Mobile `390×844`), Vite 6 Production Build (`dist/`), Android Gradle Release Build (`assembleRelease`), `apksigner` & `aapt2` Resource Verification.

## Summary: 17 / 17 Automated E2E Checks PASSED (`0` uncaught errors) + v1.2.1 Branding & APK Verified

| Feature / Acceptance Criterion | Status | Evidence |
|---|---|---|
| Premium 3D Golden Quran Launcher Icon (**نورِ تلاوت** + **NOOR-E-TILAWAT**) | **PASS** | Visually verified 1024px/512px/64px/48px/32px, legacy + round + adaptive foreground/background (`mipmap-anydpi-v26` + all 5 densities), zero clipping across Circle/Squircle/Rounded Square masks. |
| Native Android 12–16 Splash Screen & Zero-Flash Theme | **PASS** | `values/styles.xml`, `values-v31/styles.xml` (`windowSplashScreenBackground`, `splash_icon_android12`, `splash_branding_android12`), `#04241D` `windowBackground`, plus all 10 portrait/landscape density `splash.png` drawables verified inside APK via `aapt2 dump resources`. |
| Consistent Web Favicon, PWA Manifest & In-App Branding | **PASS** | Verified `/favicon.ico?v=121`, `/assets/icon-{32,64,180,192,512}.png`, `/manifest.json` (`#04241D`), branded `#initial-brand-loader`, sidebar logo, and full-screen audio player emblem. |
| Authentic 15-Line Madinah Mushaf (604 Pages, 114 Surahs, 6,236 Ayahs) | **PASS** | Verified KFGQPC dataset (`public/data/mushaf-15line.json`); Page 1, Page 440 (exact 15 lines: 13 script + 1 cartouche + 1 Bismillah), Page 604 (3 cartouches). |
| Mushaf Page Navigation, Zoom (`80%–140%`), Page Bookmark & Resume | **PASS** | Page jump, Next/Previous page, zoom `110%`, Save Page bookmark, and automatic last-read persistence verified. |
| 3 Mushaf Reading Modes (`Arabic`, `Arabic + Urdu`, `Arabic + Urdu + Tafseer`) | **PASS** | Verified clean Urdu Nastaleeq translation & Tafsir Ibn Kathir panel synced to page verses without altering Arabic lines. |
| Complete Quran Indexes (114 Surahs, 30 Paras, 7 Manzils) | **PASS** | Rendered exact counts (`114` Surah cards, `30` Para cards, `7` Manzil cards). |
| Rooh-e-Quran — Makkah (6), Madinah (5), Pakistani (3+2), International (11) | **PASS** | All 25 Qaris + 2 Urdu translation audio readers rendered & HTTP-200 verified. |
| Ajmal-ut-Tilawat — Special Surahs, Reciter Dropdown & YouTube References | **PASS** | 9 curated Surahs, 25-reciter dropdown with arrow icon, bundled playback verified (`0:02 / 11:19`), 3 external YouTube links (`target="_blank"`). |
| Expandable Full-Screen Quran Audio Player | **PASS** | Mini-player expanded cleanly into full-screen modal with v1.2.1 3D Quran artwork, seek bar, reciter switcher, speed, and repeat controls. |
| Home Dashboard (All 20 Items) & Brand Footer | **PASS** | Verified city/time/weather/prayers/Mushaf/Manzil/Rooh/Ajmal/Makkah/Madinah/Pakistani Qaris/tools + `Designed & Developed by Sardar Mobeen` / `MOBEEN DIGITAL SOLUTIONS`. |
| Prayer Times, Hanafi/Shafi'i Asr, Adhan & Optional Community Preferences | **PASS** | Verified Istanbul timezone/prayer update, Hanafi & Shafi'i Asr, Adhan previews, and separate optional Sunni/Deobandi/Sunni Barelvi selector. |
| Browser Back Navigation | **PASS** | `window.history.back()` returned cleanly without breaking navigation or exiting prematurely. |
| Guest Mode + Email/Password Auth (No Google Sign-In) & Supabase RLS | **PASS** | Zero Google Sign-In buttons; Supabase `nt_*` RLS policies preserved intact. |
| Responsive Mobile Layout (`390×844`) — Home & 15-Line Mushaf | **PASS** | Zero horizontal overflow on both Home (`False`) and 15-Line Mushaf (`False`). |
| Signed Android Release APK v1.2.1 (`versionCode 4`) | **PASS** | Built via Gradle `assembleRelease`; `apksigner verify` passed v1 + v2 with original certificate (`53573752...`); `100,409,074 bytes` (`95.76 MiB`); SHA-256 `9ad3014f89511c5d4a1c9f8a730b3479a7cf54bc4150b352fdad77b45f9b10e6`. |
| Physical Android Handset Cold-Launch Splash, Install, Hardware Back & Magnetometer | **NOT TESTED** | No physical Android device or emulator is attached in this cloud Linux VM. Must be verified on an Android 12–16 handset. |
