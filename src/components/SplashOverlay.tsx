import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';

/**
 * Coordinates native Android SplashScreen handoff with a lightweight, smooth
 * emerald-and-gold opening screen so there is zero black/white startup flash.
 */
export function SplashOverlay() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // Hide native Android splash only AFTER React has mounted its first frame
    if (Capacitor.isNativePlatform()) {
      requestAnimationFrame(() => {
        SplashScreen.hide({ fadeOutDuration: 260 }).catch(() => {});
      });
    }

    const fadeTimer = window.setTimeout(() => setFading(true), 850);
    const hideTimer = window.setTimeout(() => setVisible(false), 1200);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      id="noor-splash-overlay"
      className={`noor-splash-overlay ${fading ? 'is-fading' : ''}`}
      onClick={() => {
        setFading(true);
        window.setTimeout(() => setVisible(false), 180);
      }}
      role="status"
      aria-label="Noor-e-Tilawat — The Light of the Holy Quran"
    >
      {/* Subtle Mosque Arch & Geometric Illumination SVG */}
      <svg
        className="noor-splash-arch"
        viewBox="0 0 360 540"
        fill="none"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="noorGlow" cx="50%" cy="38%" r="52%">
            <stop offset="0%" stopColor="#e2c273" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#0b5442" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#031b15" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="540" fill="url(#noorGlow)" />
        {/* Pointed Islamic Mosque Arch inspired by Masjid al-Haram & Masjid an-Nabawi */}
        <path
          d="M32 520 V220 C32 126 112 68 180 34 C248 68 328 126 328 220 V520"
          stroke="rgba(226, 194, 115, 0.32)"
          strokeWidth="1.6"
        />
        <path
          d="M48 510 V226 C48 142 120 90 180 58 C240 90 312 142 312 226 V510"
          stroke="rgba(226, 194, 115, 0.16)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        {/* Subtle Kaaba & Nabawi Dome Geometric Silhouette */}
        <path
          d="M110 475 H250 M138 475 V456 C138 438 158 424 180 416 C202 424 222 438 222 456 V475"
          stroke="rgba(226, 194, 115, 0.28)"
          strokeWidth="1.2"
        />
        <rect
          x="164"
          y="446"
          width="32"
          height="29"
          stroke="rgba(226, 194, 115, 0.42)"
          strokeWidth="1.2"
          fill="rgba(4, 24, 19, 0.6)"
        />
        <line x1="164" y1="454" x2="196" y2="454" stroke="#e2c273" strokeWidth="1.5" />
      </svg>

      <div className="noor-splash-inner">
        <div className="noor-splash-bismillah font-quran-ui" dir="rtl">
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </div>
        <img
          src="/assets/icon-192.png"
          alt="Noor-e-Tilawat Logo"
          className="noor-splash-logo"
        />
        <div className="noor-splash-ur font-urdu" dir="rtl">
          نورِ تلاوت
        </div>
        <div className="noor-splash-en">NOOR-E-TILAWAT</div>
        <div className="noor-splash-tagline">The Light of the Holy Quran</div>
        <div className="noor-splash-credit">
          DESIGNED &amp; DEVELOPED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS
        </div>
      </div>
    </div>
  );
}
