import React from 'react';

/**
 * Refined traditional Madani Mushaf SVG corner arabesque ornament.
 * Mirrored cleanly across all four corners using CSS transforms so the
 * geometric Tazhib detail stays crisp at every DPI without crowding script.
 */
export function MushafCornerOrnament({
  position,
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
}) {
  return (
    <svg
      className={`mushaf-corner-ornament corner-${position}`}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      {/* Outer emerald & gold architectural corner bracket */}
      <path
        d="M2 38 V10 C2 5.5 5.5 2 10 2 H38"
        stroke="var(--mushaf-gold-strong)"
        strokeWidth="1.5"
      />
      <path
        d="M6 38 V13 C6 9 9 6 13 6 H38"
        stroke="var(--mushaf-emerald-accent)"
        strokeWidth="1"
        opacity="0.82"
      />
      {/* Delicate corner floral Shamsa medallion */}
      <path
        d="M8 8 C12 8 15 11 15 15 C11 15 8 12 8 8 Z"
        fill="var(--mushaf-gold-soft)"
        stroke="var(--mushaf-gold-strong)"
        strokeWidth="0.9"
      />
      <circle
        cx="11.5"
        cy="11.5"
        r="2.1"
        fill="var(--mushaf-emerald-accent)"
        stroke="var(--mushaf-gold-strong)"
        strokeWidth="0.7"
      />
      {/* Subtle geometric corner accents */}
      <path
        d="M19 6 L22 3.5 L25 6 L22 8.5 Z"
        fill="var(--mushaf-gold-strong)"
        opacity="0.75"
      />
      <path
        d="M6 19 L8.5 22 L6 25 L3.5 22 Z"
        fill="var(--mushaf-gold-strong)"
        opacity="0.75"
      />
    </svg>
  );
}

/**
 * Illuminated opening Tazhib band used on Pages 1 (Al-Fatihah) & 2 (Al-Baqarah 1-5),
 * honoring the traditional Madani Mushaf frontispiece (اللوحة الافتتاحية).
 */
export function MushafOpeningBand({ placement }: { placement: 'top' | 'bottom' }) {
  return (
    <div
      className={`mushaf-opening-tazhib band-${placement}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 28"
        preserveAspectRatio="none"
        className="mushaf-opening-tazhib-svg"
      >
        <defs>
          <pattern
            id={`tazhib-tile-${placement}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M12 2 L22 12 L12 22 L2 12 Z"
              fill="none"
              stroke="var(--mushaf-gold-strong)"
              strokeWidth="0.85"
              opacity="0.65"
            />
            <circle
              cx="12"
              cy="12"
              r="3"
              fill="var(--mushaf-gold-soft)"
              stroke="var(--mushaf-emerald-accent)"
              strokeWidth="0.7"
              opacity="0.8"
            />
          </pattern>
        </defs>
        <rect
          x="1"
          y="2"
          width="358"
          height="24"
          rx="6"
          fill="var(--mushaf-emerald-tint)"
          stroke="var(--mushaf-gold-strong)"
          strokeWidth="1.2"
        />
        <rect
          x="6"
          y="5"
          width="348"
          height="18"
          rx="4"
          fill={`url(#tazhib-tile-${placement})`}
          stroke="var(--mushaf-emerald-accent)"
          strokeWidth="0.7"
          opacity="0.85"
        />
        {/* Center Shamsa floral oval */}
        <path
          d="M142 14 C152 6 166 5 180 5 C194 5 208 6 218 14 C208 22 194 23 180 23 C166 23 152 22 142 14 Z"
          fill="var(--mushaf-emerald-deep)"
          stroke="var(--mushaf-gold-strong)"
          strokeWidth="1.15"
        />
        <circle cx="180" cy="14" r="3.6" fill="var(--mushaf-gold-strong)" />
        <circle cx="164" cy="14" r="1.8" fill="var(--mushaf-gold-strong)" opacity="0.85" />
        <circle cx="196" cy="14" r="1.8" fill="var(--mushaf-gold-strong)" opacity="0.85" />
      </svg>
    </div>
  );
}

/**
 * Authentic printed Madani Mushaf Surah Header Banner (عنوان السورة)
 * with scalloped emerald-and-gold Tazhib cartouche and flanked Makkah/Madinah
 * revelation & ayah-count medallions.
 */
export function MushafSurahBanner({
  surahNameAr,
  revelationAr,
  ayahCountAr,
}: {
  surahNameAr: string;
  revelationAr: string;
  ayahCountAr: string;
}) {
  return (
    <div className="mushaf-surah-cartouche" dir="rtl">
      <svg
        className="mushaf-surah-cartouche-bg"
        viewBox="0 0 360 44"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="surahGoldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--mushaf-emerald-tint)" />
            <stop offset="50%" stopColor="var(--mushaf-gold-soft)" />
            <stop offset="100%" stopColor="var(--mushaf-emerald-tint)" />
          </linearGradient>
        </defs>
        {/* Outer traditional rectangular double frame */}
        <rect
          x="1.5"
          y="2"
          width="357"
          height="40"
          rx="6"
          fill="url(#surahGoldGrad)"
          stroke="var(--mushaf-gold-strong)"
          strokeWidth="1.4"
        />
        <rect
          x="4.5"
          y="5"
          width="351"
          height="34"
          rx="4"
          fill="none"
          stroke="var(--mushaf-emerald-accent)"
          strokeWidth="0.75"
          opacity="0.72"
        />
        {/* Left & Right geometric side panels */}
        <path
          d="M68 5 L78 22 L68 39"
          fill="none"
          stroke="var(--mushaf-gold-strong)"
          strokeWidth="1"
          opacity="0.85"
        />
        <path
          d="M292 5 L282 22 L292 39"
          fill="none"
          stroke="var(--mushaf-gold-strong)"
          strokeWidth="1"
          opacity="0.85"
        />
        {/* Center pointed Islamic scalloped title shield */}
        <path
          d="M84 22 C93 11 106 7 122 7 H238 C254 7 267 11 276 22 C267 33 254 37 238 37 H122 C106 37 93 33 84 22 Z"
          fill="var(--mushaf-paper-core)"
          stroke="var(--mushaf-gold-strong)"
          strokeWidth="1.25"
        />
        {/* Delicate flanking lotus points */}
        <circle cx="80" cy="22" r="2.2" fill="var(--mushaf-emerald-accent)" />
        <circle cx="280" cy="22" r="2.2" fill="var(--mushaf-emerald-accent)" />
      </svg>

      <div className="mushaf-surah-cartouche-content">
        <span className="mushaf-surah-side-tag font-ar-num">{revelationAr}</span>
        <span className="mushaf-surah-title-ar font-mushaf">{surahNameAr}</span>
        <span className="mushaf-surah-side-tag font-ar-num">آياتها {ayahCountAr}</span>
      </div>
    </div>
  );
}
