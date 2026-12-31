import React from 'react';

export function BrandFooter() {
  return (
    <footer className="brand-footer" aria-label="Application Credits">
      <div className="brand-footer-inner">
        <div className="brand-footer-divider" aria-hidden="true">
          <span className="brand-footer-line" />
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <polygon
              points="12,1.5 14.9,8.5 22.5,12 14.9,15.5 12,22.5 9.1,15.5 1.5,12 9.1,8.5"
              stroke="#e2c273"
              strokeWidth="1.2"
              fill="rgba(226,194,115,0.16)"
            />
            <circle cx="12" cy="12" r="2.2" fill="#e2c273" />
          </svg>
          <span className="brand-footer-line" />
        </div>

        <div className="font-urdu" style={{ fontSize: '1.05rem', color: 'var(--gold-400)', lineHeight: 1.7 }}>
          نورِ تلاوت — قرآن، تلاوت، اذان اور روحانی رہنمائی
        </div>

        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#f7f2e5', letterSpacing: '0.02em' }}>
          Designed &amp; Developed by Sardar Mobeen
        </div>

        <div className="brand-footer-studio">MOBEEN DIGITAL SOLUTIONS</div>
      </div>
    </footer>
  );
}
