import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calculator,
  Check,
  Heart,
  Play,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAudio } from '../context/AudioContext';
import { ASMA_UL_HUSNA } from '../data/asmaUlHusna';
import {
  AUTHENTIC_DUAS,
  AUTHENTIC_HADITHS,
  KNOWLEDGE_ARTICLES,
  SALAH_GUIDE_STEPS,
  WUDU_GUIDE_STEPS,
} from '../data/islamicContent';
import { SPECIAL_SELECTIONS } from '../data/specialSurahs';

export function TasbeehView() {
  const {
    tasbeeh,
    incrementTasbeeh,
    resetTasbeeh,
    addCustomTasbeeh,
    deleteCustomTasbeeh,
    preferences,
    updatePreferences,
    showToast,
  } = useApp();

  const isUr = preferences.language === 'ur';
  const [selectedKey, setSelectedKey] = useState(tasbeeh[0]?.key || 'subhanallah');
  const [showAdd, setShowAdd] = useState(false);
  const [customEn, setCustomEn] = useState('');
  const [customAr, setCustomAr] = useState('');
  const [customTarget, setCustomTarget] = useState(33);

  const active = tasbeeh.find((c) => c.key === selectedKey) || tasbeeh[0];

  const handleTap = () => {
    if (!active) return;
    incrementTasbeeh(active.key);
    if (preferences.tasbeehVibration && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      const completedCycle = active.currentCount + 1 === active.targetCount;
      navigator.vibrate(completedCycle ? [40, 30, 60] : 18);
    }
  };

  const pct = active ? Math.min(100, Math.round((active.currentCount / Math.max(1, active.targetCount)) * 100)) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {active && (
        <div className="card-gold" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: 24 }}>
          <div className="font-arabic" style={{ fontSize: '2rem', color: 'var(--emerald-700)', lineHeight: 1.7 }}>
            {active.titleAr}
          </div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>
            {isUr ? active.titleUr : active.titleEn}
          </div>

          <button
            id="btn-tasbeeh-tap"
            className="tasbeeh-ring"
            onClick={handleTap}
            aria-label="Increment Tasbeeh counter"
          >
            <span style={{ fontSize: '3.2rem', fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {active.currentCount}
            </span>
            <span style={{ fontSize: '0.86rem', color: 'var(--gold-400)', marginTop: 6 }}>
              / {active.targetCount}
            </span>
            <span style={{ fontSize: '0.72rem', opacity: 0.78, marginTop: 8 }}>
              {isUr ? 'گنتی کے لیے ٹیپ کریں' : 'Tap to Count'}
            </span>
          </button>

          <div style={{ width: '100%', maxWidth: 320 }}>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6 }}>
              <span>Cycle: {pct}%</span>
              <span>Lifetime Total: <strong>{active.totalCount}</strong></span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn btn-sm" onClick={() => resetTasbeeh(active.key)}>
              <RotateCcw size={14} /> {isUr ? 'ری سیٹ' : 'Reset Cycle'}
            </button>
            <button
              className={`btn btn-sm ${preferences.tasbeehVibration ? 'btn-primary' : ''}`}
              onClick={() => updatePreferences({ tasbeehVibration: !preferences.tasbeehVibration })}
            >
              Vibration: {preferences.tasbeehVibration ? 'On' : 'Off'}
            </button>
            <button className="btn btn-sm btn-gold" onClick={() => setShowAdd((v) => !v)}>
              <Plus size={14} /> {isUr ? 'نئی تسبیح شامل کریں' : 'Custom Counter'}
            </button>
          </div>
        </div>
      )}

      {showAdd && (
        <form
          className="card"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, alignItems: 'end' }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!customEn.trim()) return;
            addCustomTasbeeh(customEn, customAr || customEn, customTarget);
            setCustomEn('');
            setCustomAr('');
            setCustomTarget(33);
            setShowAdd(false);
            showToast('Custom Tasbeeh counter added.');
          }}
        >
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>Dhikr Name (English / Urdu)</label>
            <input className="input" value={customEn} onChange={(e) => setCustomEn(e.target.value)} placeholder="e.g. SubhanAllahi wa bihamdihi" required />
          </div>
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>Arabic Text (Optional)</label>
            <input className="input font-arabic" value={customAr} onChange={(e) => setCustomAr(e.target.value)} placeholder="سُبْحَانَ اللَّهِ وَبِحَمْدِهِ" />
          </div>
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>Target Count</label>
            <input type="number" min={1} max={10000} className="input" value={customTarget} onChange={(e) => setCustomTarget(Number(e.target.value) || 33)} />
          </div>
          <button type="submit" className="btn btn-primary">Add Counter</button>
        </form>
      )}

      <div className="grid-2">
        {tasbeeh.map((c) => (
          <div
            key={c.key}
            className={c.key === active?.key ? 'card-gold' : 'card'}
            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
            onClick={() => setSelectedKey(c.key)}
          >
            <div>
              <div className="font-arabic" style={{ fontSize: '1.25rem', color: 'var(--emerald-700)' }}>{c.titleAr}</div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{isUr ? c.titleUr : c.titleEn}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Current: {c.currentCount}/{c.targetCount} • Total: {c.totalCount}
              </div>
            </div>
            {c.isCustom && (
              <button
                className="icon-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteCustomTasbeeh(c.key);
                }}
                aria-label="Delete custom counter"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AsmaUlHusnaView() {
  const { preferences } = useApp();
  const isUr = preferences.language === 'ur';
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ASMA_UL_HUSNA;
    return ASMA_UL_HUSNA.filter(
      (n) =>
        String(n.number) === q ||
        n.translit.toLowerCase().includes(q) ||
        n.en.toLowerCase().includes(q) ||
        n.ur.includes(query.trim()) ||
        n.ar.includes(query.trim())
    );
  }, [query]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card" style={{ position: 'relative' }}>
        <Search size={16} style={{ position: 'absolute', left: 30, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          className="input"
          style={{ paddingLeft: 38 }}
          placeholder={isUr ? 'اسماء الحسنیٰ تلاش کریں (۹۹ نام)...' : 'Search all 99 Names of Allah (Arabic, Urdu, English)...'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="grid-3">
        {list.map((name) => (
          <div key={name.number} className="card" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="status-pill gold" style={{ alignSelf: 'center', padding: '2px 10px', fontSize: '0.72rem' }}>
              {name.number} / 99
            </span>
            <div className="font-arabic" style={{ fontSize: '2.1rem', color: 'var(--emerald-700)', lineHeight: 1.6 }}>
              {name.ar}
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{name.translit}</div>
            <div className="font-urdu" style={{ fontSize: '1rem', color: 'var(--text-primary)', lineHeight: 1.8 }}>
              {name.ur}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{name.en}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DuasAndAzkarView() {
  const { preferences, bookmarks, toggleBookmark, showToast } = useApp();
  const isUr = preferences.language === 'ur';
  const [cat, setCat] = useState<'all' | 'morning' | 'evening' | 'masnoon' | 'daily'>('all');

  const items = useMemo(
    () => (cat === 'all' ? AUTHENTIC_DUAS : AUTHENTIC_DUAS.filter((d) => d.category === cat)),
    [cat]
  );

  const shareDua = async (d: (typeof AUTHENTIC_DUAS)[number]) => {
    const text = `${d.titleEn}\n\n${d.ar}\n\n${d.ur}\n\n${d.en}\n— Source: ${d.reference} | Noor-e-Tilawat`;
    try {
      if (navigator.share) await navigator.share({ title: d.titleEn, text });
      else {
        await navigator.clipboard.writeText(text);
        showToast('Dua copied with authentic reference.');
      }
    } catch {
      // dismissed
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="segmented">
        {[
          { id: 'all', en: 'All Duas', ur: 'تمام دعائیں' },
          { id: 'morning', en: 'Morning Azkar', ur: 'صبح کے اذکار' },
          { id: 'evening', en: 'Evening Azkar', ur: 'شام کے اذکار' },
          { id: 'masnoon', en: 'Masnoon Duas', ur: 'مسنون دعائیں' },
          { id: 'daily', en: 'Daily Quranic Duas', ur: 'قرآنی دعائیں' },
        ].map((c) => (
          <button
            key={c.id}
            className={`segmented-btn ${cat === c.id ? 'active' : ''}`}
            onClick={() => setCat(c.id as typeof cat)}
          >
            {isUr ? c.ur : c.en}
          </button>
        ))}
      </div>

      {items.map((d) => {
        const saved = bookmarks.some((b) => b.kind === 'dua' && b.refId === d.id);
        return (
          <article key={d.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>{isUr ? d.titleUr : d.titleEn}</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Source: {d.reference} • Recommended: {d.repeatCount}x
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-sm"
                  style={saved ? { borderColor: 'var(--gold-500)', color: 'var(--gold-600)' } : undefined}
                  onClick={() => {
                    const added = toggleBookmark({ kind: 'dua', refId: d.id, title: d.titleEn, note: d.reference });
                    showToast(added ? 'Dua saved to favorites.' : 'Removed from favorites.');
                  }}
                >
                  <Heart size={14} fill={saved ? 'currentColor' : 'none'} />
                </button>
                <button className="btn btn-sm" onClick={() => shareDua(d)}>
                  <Share2 size={14} />
                </button>
              </div>
            </div>
            <div className="font-arabic" style={{ fontSize: '1.55rem', textAlign: 'right', lineHeight: 2.1, color: 'var(--text-arabic)' }}>
              {d.ar}
            </div>
            <div style={{ fontSize: '0.82rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>{d.translit}</div>
            <div className="font-urdu" style={{ fontSize: '1rem', textAlign: 'right', color: 'var(--text-primary)' }}>
              {d.ur}
            </div>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{d.en}</p>
          </article>
        );
      })}
    </div>
  );
}

export function SpecialSurahsView() {
  const { preferences, openQuran } = useApp();
  const { playSurah } = useAudio();
  const isUr = preferences.language === 'ur';

  return (
    <div className="grid-2">
      {SPECIAL_SELECTIONS.map((sel) => (
        <div key={sel.id} className="card-gold" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.02rem' }}>{isUr ? sel.titleUr : sel.titleEn}</h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  {isUr ? sel.subtitleUr : sel.subtitleEn}
                </div>
              </div>
              <span className="font-arabic" style={{ fontSize: '1.45rem', color: 'var(--emerald-700)' }}>
                {sel.titleAr}
              </span>
            </div>
            <p style={{ margin: '8px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {isUr ? sel.recommendedTimeUr : sel.recommendedTimeEn} • <strong>{sel.reference}</strong>
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-sm btn-primary"
              style={{ flex: 1 }}
              onClick={() => openQuran({ surah: sel.primarySurah, mode: 'special', specialId: sel.id })}
            >
              <Sparkles size={14} /> {isUr ? 'قرآنی متن پڑھیں' : 'Read Complete Text'}
            </button>
            <button className="btn btn-sm" onClick={() => playSurah(sel.primarySurah)}>
              <Play size={14} /> {isUr ? 'تلاوت سنیں' : 'Audio'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WuduSalahGuideView() {
  const { preferences } = useApp();
  const isUr = preferences.language === 'ur';
  const [section, setSection] = useState<'wudu' | 'salah'>('wudu');
  const steps = section === 'wudu' ? WUDU_GUIDE_STEPS : SALAH_GUIDE_STEPS;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="segmented">
          <button className={`segmented-btn ${section === 'wudu' ? 'active' : ''}`} onClick={() => setSection('wudu')}>
            {isUr ? 'وضو کا طریقہ' : 'Wudu (Ablution) Guide'}
          </button>
          <button className={`segmented-btn ${section === 'salah' ? 'active' : ''}`} onClick={() => setSection('salah')}>
            {isUr ? 'نماز کا طریقہ' : 'Salah (Prayer) Guide'}
          </button>
        </div>
        <span className="status-pill">Educational Guide — Sunnah Referenced</span>
      </div>

      {steps.map((st) => (
        <div key={st.step} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="status-pill gold">Step {st.step}</span>
              <strong>{isUr ? st.titleUr : st.titleEn}</strong>
            </div>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{st.reference}</span>
          </div>
          {st.ar && (
            <div className="font-arabic" style={{ fontSize: '1.45rem', textAlign: 'right', color: 'var(--emerald-700)', lineHeight: 2 }}>
              {st.ar}
            </div>
          )}
          <div className="font-urdu" style={{ fontSize: '0.98rem', textAlign: 'right', color: 'var(--text-primary)' }}>
            {st.ur}
          </div>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{st.en}</p>
        </div>
      ))}
    </div>
  );
}

export function ZakatCalculatorView() {
  const { preferences } = useApp();
  const isUr = preferences.language === 'ur';

  const [currency, setCurrency] = useState<'PKR' | 'USD' | 'GBP' | 'SAR'>('PKR');
  const [nisabBasis, setNisabBasis] = useState<'silver' | 'gold'>('silver');
  const [goldPerGram, setGoldPerGram] = useState(26500);
  const [silverPerGram, setSilverPerGram] = useState(310);

  const [cash, setCash] = useState(0);
  const [goldGrams, setGoldGrams] = useState(0);
  const [silverGrams, setSilverGrams] = useState(0);
  const [investments, setInvestments] = useState(0);
  const [debts, setDebts] = useState(0);

  const handleCurrencyChange = (cur: 'PKR' | 'USD' | 'GBP' | 'SAR') => {
    setCurrency(cur);
    if (cur === 'PKR') {
      setGoldPerGram(26500);
      setSilverPerGram(310);
    } else if (cur === 'USD') {
      setGoldPerGram(95);
      setSilverPerGram(1.1);
    } else if (cur === 'GBP') {
      setGoldPerGram(75);
      setSilverPerGram(0.88);
    } else {
      setGoldPerGram(356);
      setSilverPerGram(4.1);
    }
  };

  // Standard classical Nisab weights: 87.48g gold (7.5 Tola) or 612.36g silver (52.5 Tola)
  const nisabThreshold = nisabBasis === 'silver' ? 612.36 * silverPerGram : 87.48 * goldPerGram;
  const totalAssets = cash + goldGrams * goldPerGram + silverGrams * silverPerGram + investments;
  const netZakatable = Math.max(0, totalAssets - debts);
  const isEligible = netZakatable >= nisabThreshold && nisabThreshold > 0;
  const zakatDue = isEligible ? netZakatable * 0.025 : 0;

  const fmt = (n: number) => `${currency} ${Math.round(n).toLocaleString()}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="emerald-hero">
        <div className="emerald-hero-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span className="status-pill gold" style={{ background: 'rgba(202,162,70,0.2)', color: 'var(--gold-400)' }}>
              <Calculator size={13} /> {isUr ? 'زکوٰۃ کیلکولیٹر (2.5%)' : 'Zakat Calculator (2.5% Annual)'}
            </span>
            <h2 style={{ margin: '10px 0 4px', fontSize: '1.8rem' }}>{fmt(zakatDue)}</h2>
            <div style={{ fontSize: '0.85rem', opacity: 0.86 }}>
              {isEligible
                ? `Zakat Payable (Net wealth ${fmt(netZakatable)} meets ${nisabBasis} Nisab of ${fmt(nisabThreshold)})`
                : `Below ${nisabBasis} Nisab threshold (${fmt(nisabThreshold)}) — No Zakat obligatory on entered amount`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(['PKR', 'USD', 'GBP', 'SAR'] as const).map((c) => (
              <button key={c} className={`btn btn-sm ${currency === c ? 'btn-gold' : ''}`} onClick={() => handleCurrencyChange(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Nisab Basis</label>
          <select className="select" value={nisabBasis} onChange={(e) => setNisabBasis(e.target.value as 'silver' | 'gold')}>
            <option value="silver">Silver Nisab — 612.36g / 52.5 Tola (Cautious / Hanafi Standard)</option>
            <option value="gold">Gold Nisab — 87.48g / 7.5 Tola</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Local Gold Rate ({currency} / gram)</label>
          <input type="number" min={0} className="input" value={goldPerGram} onChange={(e) => setGoldPerGram(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Local Silver Rate ({currency} / gram)</label>
          <input type="number" min={0} className="input" value={silverPerGram} onChange={(e) => setSilverPerGram(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Cash & Bank Savings ({currency})</label>
          <input type="number" min={0} className="input" value={cash} onChange={(e) => setCash(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Gold Owned (grams)</label>
          <input type="number" min={0} className="input" value={goldGrams} onChange={(e) => setGoldGrams(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Silver Owned (grams)</label>
          <input type="number" min={0} className="input" value={silverGrams} onChange={(e) => setSilverGrams(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Business Goods, Shares & Receivables ({currency})</label>
          <input type="number" min={0} className="input" value={investments} onChange={(e) => setInvestments(Number(e.target.value) || 0)} />
        </div>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>Immediate Due Debts / Liabilities ({currency})</label>
          <input type="number" min={0} className="input" value={debts} onChange={(e) => setDebts(Number(e.target.value) || 0)} />
        </div>
      </div>

      <div className="card" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        <strong>Assumptions & Scholarly Disclaimer:</strong> Default gold/silver rates are editable estimates—please update them to today’s local bullion market price in {currency}. Zakat is calculated at 2.5% (1/40th) on net zakatable assets held for one lunar year (Hawl) at or above Nisab (87.48g gold or 612.36g silver). Personal residence, everyday clothing, and vehicles for personal use are excluded. For complex portfolios, consult a qualified Mufti.
      </div>
    </div>
  );
}

export function RamadanTrackerView() {
  const { ramadan, updateRamadanDay, preferences } = useApp();
  const isUr = preferences.language === 'ur';

  const stats = useMemo(() => {
    let fasted = 0;
    let taraweeh = 0;
    let pages = 0;
    let sadaqah = 0;
    for (let d = 1; d <= 30; d++) {
      const log = ramadan.days[d];
      if (!log) continue;
      if (log.fasted) fasted++;
      if (log.taraweeh) taraweeh++;
      pages += log.quranPages || 0;
      if (log.sadaqah) sadaqah++;
    }
    return { fasted, taraweeh, pages, sadaqah };
  }, [ramadan.days]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="grid-4">
        <div className="card-gold" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--emerald-700)' }}>{stats.fasted}/30</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{isUr ? 'روزے' : 'Fasts Kept'}</div>
        </div>
        <div className="card-gold" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--emerald-700)' }}>{stats.taraweeh}/30</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{isUr ? 'تراویح' : 'Taraweeh'}</div>
        </div>
        <div className="card-gold" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--emerald-700)' }}>{stats.pages}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{isUr ? 'قرآن صفحات' : 'Quran Pages'}</div>
        </div>
        <div className="card-gold" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--emerald-700)' }}>{stats.sadaqah}/30</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{isUr ? 'صدقہ و خیرات' : 'Charity Days'}</div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title" style={{ marginBottom: 12 }}>
          {isUr ? 'رمضان ۳۰ روزہ عبادت ٹریکر' : '30-Day Ramadan Worship Tracker'}
        </h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ramadan Day</th>
                <th>Fasted</th>
                <th>Taraweeh</th>
                <th>Dhikr</th>
                <th>Sadaqah</th>
                <th>Quran Pages</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
                const log = ramadan.days[day] || { fasted: false, taraweeh: false, quranPages: 0, dhikr: false, sadaqah: false };
                return (
                  <tr key={day}>
                    <td>
                      <strong>Day {day}</strong>
                      {day >= 21 && day % 2 === 1 ? ' (Odd Night)' : ''}
                    </td>
                    {(['fasted', 'taraweeh', 'dhikr', 'sadaqah'] as const).map((field) => (
                      <td key={field}>
                        <button
                          className={`btn btn-sm ${log[field] ? 'btn-primary' : ''}`}
                          onClick={() => updateRamadanDay(day, { [field]: !log[field] })}
                          aria-label={`Ramadan day ${day} ${field}`}
                        >
                          {log[field] ? <Check size={14} /> : '—'}
                        </button>
                      </td>
                    ))}
                    <td>
                      <input
                        type="number"
                        min={0}
                        max={604}
                        className="input"
                        style={{ width: 78, padding: '5px 8px' }}
                        value={log.quranPages}
                        onChange={(e) => updateRamadanDay(day, { quranPages: Math.max(0, Number(e.target.value) || 0) })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function KnowledgeAndHadithView() {
  const { preferences } = useApp();
  const isUr = preferences.language === 'ur';
  const [tab, setTab] = useState<'hadith' | 'articles'>('hadith');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="segmented">
        <button className={`segmented-btn ${tab === 'hadith' ? 'active' : ''}`} onClick={() => setTab('hadith')}>
          {isUr ? 'مستند احادیث' : 'Authentic Hadiths (Sourced)'}
        </button>
        <button className={`segmented-btn ${tab === 'articles' ? 'active' : ''}`} onClick={() => setTab('articles')}>
          {isUr ? 'اسلامی تعلیم و آگاہی' : 'Islamic Knowledge (Educational)'}
        </button>
      </div>

      {tab === 'hadith' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {AUTHENTIC_HADITHS.map((h) => (
            <article key={h.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span className="status-pill gold">{isUr ? h.topicUr : h.topicEn}</span>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>{h.source}</span>
              </div>
              <div className="font-arabic" style={{ fontSize: '1.45rem', textAlign: 'right', lineHeight: 2 }}>
                {h.ar}
              </div>
              <div className="font-urdu" style={{ fontSize: '1rem', textAlign: 'right', color: 'var(--text-primary)' }}>
                {h.ur}
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                “{h.en}” — <strong>{h.narrator}</strong>
              </p>
            </article>
          ))}
        </div>
      )}

      {tab === 'articles' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {KNOWLEDGE_ARTICLES.map((art) => (
            <article key={art.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <span className="status-pill online">{isUr ? art.categoryUr : art.categoryEn}</span>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Educational Reference: {art.sources}</span>
              </div>
              <h3 style={{ margin: 0 }}>{isUr ? art.titleUr : art.titleEn}</h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {isUr ? art.summaryUr : art.summaryEn}
              </p>
              <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
                {(isUr ? art.pointsUr : art.pointsEn).map((pt, i) => (
                  <li key={i} className={isUr ? 'font-urdu' : undefined} style={isUr ? { textAlign: 'right', listStylePosition: 'inside' } : undefined}>
                    {pt}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function BookmarksAndHistoryView() {
  const { meta, bookmarks, removeBookmark, history, clearHistory, openQuran, preferences } = useApp();
  const isUr = preferences.language === 'ur';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <h3 className="section-title" style={{ marginBottom: 12 }}>
          <Bookmark size={16} style={{ display: 'inline', verticalAlign: '-2px' }} /> {isUr ? `محفوظ بک مارکس (${bookmarks.length})` : `Saved Bookmarks & Favorites (${bookmarks.length})`}
        </h3>
        {bookmarks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            No bookmarks saved yet. Tap the bookmark icon on any Quran Ayah or Dua to save it here (syncs automatically when signed in).
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {bookmarks.map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-surface-alt)',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{b.title}</div>
                  {b.note && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {b.note}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {b.surahNumber && (
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => openQuran({ surah: b.surahNumber!, ayah: b.ayahNumber || 1, mode: 'surah' })}
                    >
                      <BookOpen size={13} /> Open
                    </button>
                  )}
                  <button className="btn btn-sm" onClick={() => removeBookmark(b.id)} aria-label="Remove bookmark">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-head">
          <h3 className="section-title">{isUr ? `تلاوت کی ہسٹری (${history.length})` : `Reading History (${history.length})`}</h3>
          {history.length > 0 && (
            <button className="btn btn-sm" onClick={clearHistory}>Clear History</button>
          )}
        </div>
        {history.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>Your recent Quran reading sessions will appear here.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {history.slice(0, 20).map((h) => {
              const s = meta?.surahs[h.surahNumber - 1];
              return (
                <div
                  key={h.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--bg-surface-alt)',
                  }}
                >
                  <div>
                    <strong>{s ? `${s.number}. ${s.englishName}` : `Surah ${h.surahNumber}`} — Ayah {h.ayahNumber}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Para {h.juzNumber} • Page {h.pageNumber} • {new Date(h.readAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => openQuran({ surah: h.surahNumber, ayah: h.ayahNumber, mode: 'surah' })}
                  >
                    Resume
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
