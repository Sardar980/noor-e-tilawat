# Noor-e-Tilawat v1.2.0 — Comprehensive Testing Report

**Version:** `1.2.0` (`versionCode 3`)  
**Package:** `com.sardarmobeen.nooretilawat`  
**Test Environment:** Headless Chromium (Playwright Desktop `1280×860` & Mobile `390×844`), Vite 6 Production Build (`dist/`), Android Gradle Release Build (`assembleRelease`), `apksigner` & `aapt2` Verification.

## Summary: 17 / 17 Automated E2E Checks PASSED (`0` uncaught errors)

| Feature / Acceptance Criterion | Status | Evidence |
|---|---|---|
| Authentic 15-Line Madinah Mushaf (604 Pages, 114 Surahs, 6,236 Ayahs) | **PASS** | Verified KFGQPC dataset (`public/data/mushaf-15line.json`); Page 1, Page 440 (exact 15 lines: 13 script + 1 cartouche + 1 Bismillah), Page 604 (3 cartouches). |
| Mushaf Page Navigation, Zoom (`80%–140%`), Page Bookmark & Resume | **PASS** | Page jump, Next/Previous page, zoom `110%`, Save Page bookmark, and automatic last-read persistence verified. |
| 3 Mushaf Reading Modes (`Arabic`, `Arabic + Urdu`, `Arabic + Urdu + Tafseer`) | **PASS** | Verified clean Urdu Nastaleeq translation & Tafsir Ibn Kathir panel synced to page verses without altering Arabic lines. |
| Complete Quran Indexes (114 Surahs, 30 Paras, 7 Manzils) | **PASS** | Rendered exact counts (`114` Surah cards, `30` Para cards, `7` Manzil cards). |
| Rooh-e-Quran — Makkah Mukarramah Category (6 Imams) | **PASS** | Sudais, Maher Al-Muaiqly, Yasser Al-Dosari, Bandar Baleelah, Al-Juhany, Shuraim rendered & HTTP-200 audio verified. |
| Rooh-e-Quran — Madinah Munawwarah Category (5 Imams) | **PASS** | Ali Al-Hudhaify, Salah Al-Budair, Abdul Bari Al-Thubaity, Abdul Mohsen Al-Qasim, Muhammad Ayyub rendered & HTTP-200 verified. |
| Rooh-e-Quran — Pakistani Reciters & Urdu Audio (3 + 2) | **PASS** | Qari Syed Sadaqat Ali, Qari Shakir Qasmi, Sudais & Shuraim + Urdu, plus Dr. Farhat Hashmi & Shamshad Ali Khan. |
| Rooh-e-Quran — International Famous Reciters (11 Qaris) | **PASS** | Alafasy, Abdul Basit (Murattal/Mujawwad), Minshawi, Hussary, Ghamdi, Qatami, Shatri, Idris Abkar, Fares Abbad, Hani Ar-Rifai. |
| Ajmal-ut-Tilawat — Special Surahs, Reciter Dropdown & YouTube References | **PASS** | 9 curated Surahs, 25-reciter dropdown with arrow icon, bundled playback verified (`0:02 / 11:19`), 3 external YouTube links (`target="_blank"`). |
| Expandable Full-Screen Quran Audio Player | **PASS** | Mini-player expanded cleanly into full-screen modal with artwork, seek bar, reciter switcher, speed, and repeat controls. |
| Home Dashboard (All 20 Items) & Brand Footer | **PASS** | Verified city/time/weather/prayers/Mushaf/Manzil/Rooh/Ajmal/Makkah/Madinah/Pakistani Qaris/tools + `Designed & Developed by Sardar Mobeen` / `MOBEEN DIGITAL SOLUTIONS`. |
| Prayer Times, Hanafi/Shafi'i Asr, Adhan & Optional Community Preferences | **PASS** | Verified Istanbul timezone/prayer update, Hanafi & Shafi'i Asr, Adhan previews, and separate optional Sunni/Deobandi/Sunni Barelvi selector. |
| Browser Back Navigation | **PASS** | `window.history.back()` returned cleanly without breaking navigation or exiting prematurely. |
| Guest Mode + Email/Password Auth (No Google Sign-In) & Supabase RLS | **PASS** | Zero Google Sign-In buttons; Supabase `nt_*` RLS policies preserved intact. |
| Responsive Mobile Layout (`390×844`) — Home & 15-Line Mushaf | **PASS** | Zero horizontal overflow on both Home (`False`) and 15-Line Mushaf (`False`). |
| Signed Android Release APK v1.2.0 (`versionCode 3`) | **PASS** | Built via Gradle `assembleRelease`; `apksigner verify` passed v1 + v2 with original certificate (`53573752...`); `101,802,673 bytes` (`97.09 MiB`). |
| Physical Android Handset Installation / Hardware Back / Lock-Screen Buttons / Magnetometer | **NOT TESTED** | No physical Android device or emulator is attached in this cloud Linux VM. Must be verified on an Android 12–16 handset. |
