import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Play, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { SEVEN_MANZILS } from '../data/manzils';

export function ManzilView() {
  const { meta, preferences, openQuran } = useApp();
  const { playSurah } = useAudio();
  const isUr = preferences.language === 'ur';
  const [expandedManzil, setExpandedManzil] = useState<number | null>(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero Banner for All 7 Manzils */}
      <section className="manzil-feature-card">
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span className="status-pill gold" style={{ background: 'rgba(202,160,67,0.22)', color: 'var(--gold-400)' }}>
              <ShieldCheck size={13} /> {isUr ? 'قرآنِ مجید کی سات منازل' : 'Seven Classical Manzil Divisions'}
            </span>
            <h2 style={{ margin: '10px 0 4px', fontSize: '1.45rem', display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <span className="font-urdu" style={{ color: 'var(--gold-400)' }}>منزل (۷ منازل)</span>
              <span>MANZIL — Complete 7-Day Quran Division</span>
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'rgba(250, 245, 232, 0.85)', maxWidth: 680 }}>
              {isUr
                ? 'مکمل قرآنِ مجید (۱۱۴ سورتیں، ۶۲۳۶ آیات) کی مستند ۷ منازل — روزانہ ایک منزل تلاوت کر کے ایک ہفتے میں قرآنِ پاک مکمل کریں۔'
                : 'Authentic 7-part division of the entire Holy Quran (114 Surahs • 6,236 Ayahs • 604 Pages), verified against Uthmani Quran metadata for structured weekly completion, Arabic reading, Urdu translation, bookmarks, and audio recitation.'}
            </p>
          </div>
          <button
            className="btn btn-gold btn-sm"
            onClick={() => openQuran({ surah: 1, mode: 'special', specialId: 'manzil', openInReader: true })}
          >
            {isUr ? 'حفاظت کی منزل (۳۳ آیات) پڑھیں' : 'Open Protection Manzil (33 Passages)'}
          </button>
        </div>
      </section>

      {/* All 7 Manzil Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {SEVEN_MANZILS.map((m) => {
          const isOpen = expandedManzil === m.manzil;
          const includedSurahs = meta
            ? meta.surahs.filter((s) => s.number >= m.startSurah && s.number <= m.endSurah)
            : [];

          return (
            <div key={m.manzil} id={`manzil-card-${m.manzil}`} className="card-gold" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="status-pill gold">
                      {isUr ? `منزل ${m.manzil} / ۷` : `Manzil ${m.manzil} of 7`}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {isUr ? m.weeklyDayUr : m.weeklyDayEn}
                    </span>
                  </div>
                  <h3 style={{ margin: '8px 0 3px', fontSize: '1.12rem' }}>
                    {isUr ? `${m.titleUr} — ${m.surahRangeUr}` : `${m.titleEn}: ${m.surahRangeEn}`}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {m.surahCount} {isUr ? 'سورتیں' : 'Surahs'} • {m.ayahCount.toLocaleString()} {isUr ? 'آیات' : 'Ayahs'} • Pages {m.startPage}–{m.endPage}
                  </div>
                </div>

                <div className="font-arabic" style={{ fontSize: '1.55rem', color: 'var(--emerald-700)' }}>
                  {m.titleAr}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  id={`btn-read-manzil-${m.manzil}`}
                  className="btn btn-sm btn-primary"
                  onClick={() =>
                    openQuran({
                      surah: m.startSurah,
                      ayah: 1,
                      mode: 'manzil',
                      manzil: m.manzil,
                      openInReader: true,
                    })
                  }
                >
                  <BookOpen size={14} /> {isUr ? `منزل ${m.manzil} پڑھیں` : `Read Manzil ${m.manzil}`}
                </button>

                <button
                  className="btn btn-sm"
                  onClick={() => playSurah(m.startSurah)}
                >
                  <Play size={14} /> {isUr ? 'آڈیو تلاوت' : `Play From Surah ${m.startSurah}`}
                </button>

                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => setExpandedManzil(isOpen ? null : m.manzil)}
                >
                  {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  <span>{isOpen ? (isUr ? 'سورتیں چھپائیں' : 'Hide Surahs') : isUr ? `شامل ${m.surahCount} سورتیں دیکھیں` : `Browse ${m.surahCount} Surahs`}</span>
                </button>
              </div>

              {isOpen && includedSurahs.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                    gap: 8,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  {includedSurahs.map((s) => (
                    <div
                      key={s.number}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 11,
                        background: 'var(--bg-surface-alt)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <button
                        style={{
                          border: 'none',
                          background: 'transparent',
                          textAlign: 'left',
                          padding: 0,
                          flex: 1,
                          minWidth: 0,
                        }}
                        onClick={() => openQuran({ surah: s.number, ayah: 1, mode: 'surah', openInReader: true })}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                          {s.number}. {s.englishName}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {s.ayahCount} Ayahs • p.{s.startPage}
                        </div>
                      </button>
                      <button
                        className="icon-btn"
                        style={{ width: 30, height: 30 }}
                        onClick={() => playSurah(s.number)}
                        aria-label={`Play Surah ${s.englishName}`}
                      >
                        <Play size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
