// VARIANT 3 — Variance-First Pattern Canvas
// Forget grids first. The screen leads with a dashboard of every detected
// variance pattern across every benefit. The mental model shifts: you're
// editing *patterns*, not rows. Each card opens a focused inspector that
// edits its rows in place. The grid only appears on demand ("Show rows")
// underneath the inspector.

import React from "react";

// Lazy lookups against window.X. Babel-standalone with multiple
// text/babel data-type="module" scripts may execute their bodies out
// of document order, so we can't destructure at load time — by then
// the producers may not have assigned to window yet. These wrappers
// resolve at render time (when components are actually called), by
// which point tryMount has waited for every window.* to be set.
const Icon = new Proxy({}, { get: (_, k) => window.Icon && window.Icon[k] });
const Btn = (...a) => window.Btn(...a);
const Badge = (...a) => window.Badge(...a);
const fmt = (...a) => window.fmt(...a);
const PatternField = (...a) => window.PatternField(...a);

function VariantVarianceCanvas({ lines, onUpdateLines }) {
  const { BENEFITS, detectPatterns } = window.BRO_DATA;

  const [filter, setFilter] = React.useState('all'); // all | uniform | mixed | edited
  const [focusedKey, setFocusedKey] = React.useState(null);

  // Group lines by benefit; detect patterns per benefit; build cards array
  const cards = React.useMemo(() => {
    const out = [];
    BENEFITS.forEach((b) => {
      const blines = lines.filter((l) => l.benefitId === b.id);
      if (!blines.length) return;
      const patterns = detectPatterns(blines);
      out.push({ benefit: b, patterns, totalRows: blines.length });
    });
    return out;
  }, [lines]);

  const editedByBenefit = React.useMemo(() => {
    const out = {};
    lines.forEach((l) => {
      if (l.value !== l.orig.value || l.min !== l.orig.min || l.max !== l.orig.max) {
        out[l.benefitId] = (out[l.benefitId] || 0) + 1;
      }
    });
    return out;
  }, [lines]);

  let visible = cards;
  if (filter === 'uniform') visible = visible.filter((c) => c.patterns.length === 1);
  if (filter === 'mixed')   visible = visible.filter((c) => c.patterns.length > 1);
  if (filter === 'edited')  visible = visible.filter((c) => editedByBenefit[c.benefit.id]);

  const focusedCard = focusedKey ? cards.find((c) => focusedKey.startsWith(c.benefit.id + '::')) : null;
  const focusedPattern = focusedCard?.patterns.find((p) => `${focusedCard.benefit.id}::${p.key}` === focusedKey);

  return (
    <div className="bro-grow bro-flex" style={{ gap: 12, minHeight: 0 }}>
      {/* Canvas */}
      <div className="bro-grow bro-flex-col" style={{ minWidth: 0, overflow: 'hidden' }}>
        {/* Filters */}
        <div className="bro-row" style={{ gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          <Badge tone="informative"><Icon.Sparkle size={10} /> Variance-first view</Badge>
          {[
            ['all',     `All benefits (${cards.length})`],
            ['mixed',   `Mixed (${cards.filter((c) => c.patterns.length > 1).length})`],
            ['uniform', `Uniform (${cards.filter((c) => c.patterns.length === 1).length})`],
            ['edited',  `Edited (${Object.keys(editedByBenefit).length})`],
          ].map(([k, label]) => (
            <button key={k} className={`bro-benefit-pill ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>{label}</button>
          ))}
          <div className="bro-grow" />
          <span style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>
            Click any card to edit its rows · {cards.reduce((a, c) => a + c.patterns.length, 0)} patterns across {lines.length.toLocaleString()} rows
          </span>
        </div>

        <div style={{ overflow: 'auto', flex: 1, paddingRight: 4 }}>
          {visible.map((card) => {
            const dominant = card.patterns[0];
            const isMixed = card.patterns.length > 1;
            return (
              <div key={card.benefit.id} style={{ marginBottom: 16 }}>
                <div className="bro-row" style={{ marginBottom: 6, justifyContent: 'space-between' }}>
                  <div className="bro-row" style={{ gap: 8 }}>
                    <span style={{ font: 'var(--epr-font-heading-xs)', color: 'var(--epr-text-heading)' }}>{card.benefit.name}</span>
                    <Badge tone="neutral">{card.totalRows.toLocaleString()} rows</Badge>
                    {isMixed ? <Badge tone="notice">{card.patterns.length} patterns</Badge> : <Badge tone="positive">uniform</Badge>}
                    {editedByBenefit[card.benefit.id] ? <Badge tone="positive">{editedByBenefit[card.benefit.id]} edited</Badge> : null}
                  </div>
                  <span style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{card.benefit.calc}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                  {card.patterns.map((p) => {
                    const fullKey = `${card.benefit.id}::${p.key}`;
                    const isFocused = fullKey === focusedKey;
                    const editedInPattern = p.rows.filter((r) => r.value !== r.orig.value).length;
                    const pct = (p.rows.length / card.totalRows) * 100;
                    return (
                      <button key={fullKey} className={`bro-pattern ${isFocused ? 'active' : ''}`} onClick={() => setFocusedKey(isFocused ? null : fullKey)} style={{ alignItems: 'stretch', flexDirection: 'column', gap: 8, padding: '12px 14px' }}>
                        <div className="bro-row" style={{ justifyContent: 'space-between' }}>
                          <div className="bro-pattern-value">{fmt(p.value, { percent: p.percent })}</div>
                          <div className="bro-pattern-count">{p.rows.length} row{p.rows.length === 1 ? '' : 's'}</div>
                        </div>
                        <div className="bro-bar-track"><div className="bro-bar-fill" style={{ width: `${pct}%` }} /></div>
                        <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', display: 'flex', justifyContent: 'space-between' }}>
                          <span>{Math.round(pct)}% of {card.benefit.name}</span>
                          {editedInPattern > 0 ? <span style={{ color: 'var(--epr-positive-900)', fontWeight: 700 }}>{editedInPattern} edited</span> : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inspector rail */}
      <div className="bro-card bro-flex-col" style={{ width: 380, flexShrink: 0, overflow: 'hidden' }}>
        {focusedPattern ? (
          <PatternInspector key={focusedKey} card={focusedCard} pattern={focusedPattern} onApply={onUpdateLines} onClose={() => setFocusedKey(null)} />
        ) : (
          <div style={{ padding: 24, color: 'var(--epr-text-tertiary)', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', gap: 12 }}>
            <span style={{ color: 'var(--epr-accent-700)' }}><Icon.Sparkle size={24} /></span>
            <div>
              <div style={{ font: 'var(--epr-font-ui)', color: 'var(--epr-text-heading)', fontWeight: 600, marginBottom: 4 }}>Pick a pattern card</div>
              <div style={{ font: 'var(--epr-font-ui-sm)' }}>Each card represents a group of rate lines that share the same value. Click one to bulk-edit it.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PatternInspector({ card, pattern, onApply, onClose }) {
  const [form, setForm] = React.useState({ value: '', min: '', max: '' });
  const [showRows, setShowRows] = React.useState(true);
  React.useEffect(() => { setForm({ value: '', min: '', max: '' }); setShowRows(true); }, [pattern.key]);

  const handleApply = () => {
    const updates = {};
    pattern.rows.forEach((r) => {
      const next = { ...r };
      if (form.value !== '' && !isNaN(parseFloat(form.value))) next.value = parseFloat(form.value);
      if (form.min !== '' && !isNaN(parseFloat(form.min))) next.min = parseFloat(form.min);
      if (form.max !== '' && !isNaN(parseFloat(form.max))) next.max = parseFloat(form.max);
      updates[r.id] = next;
    });
    onApply(updates);
    setForm({ value: '', min: '', max: '' });
  };

  // Group affected rows by classification for the preview
  const byClass = {};
  pattern.rows.forEach((r) => {
    const k = `${r.classification} · ${r.subClass}`;
    (byClass[k] = byClass[k] || []).push(r);
  });

  return (
    <>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--epr-border-subtle)', background: 'var(--epr-accent-100)' }}>
        <div className="bro-row" style={{ justifyContent: 'space-between' }}>
          <div className="bro-row" style={{ gap: 6 }}>
            <span style={{ color: 'var(--epr-accent-900)' }}><Icon.Sparkle /></span>
            <span style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-accent-1000)', fontWeight: 700 }}>{card.benefit.name} · pattern</span>
          </div>
          <Btn variant="quiet" size="sm" icon onClick={onClose} ariaLabel="Close"><Icon.X /></Btn>
        </div>
        <div style={{ font: 'var(--epr-font-heading-sm)', color: 'var(--epr-text-heading)', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
          {fmt(pattern.value, { percent: pattern.percent })} <span style={{ color: 'var(--epr-text-tertiary)', font: 'var(--epr-font-ui-sm)', fontWeight: 400 }}>· {pattern.rows.length} rows</span>
        </div>
        <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{pattern.calc}</div>
      </div>

      {/* Form */}
      <div style={{ padding: 14, borderBottom: '1px solid var(--epr-border-subtle)' }}>
        <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700, marginBottom: 8 }}>Update pattern</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
          <PatternField label="Value" value={form.value} placeholder={fmt(pattern.value, { percent: pattern.percent })} onChange={(v) => setForm((f) => ({ ...f, value: v }))} percent={pattern.percent} />
          <PatternField label="Min" value={form.min} placeholder={fmt(pattern.min)} onChange={(v) => setForm((f) => ({ ...f, min: v }))} />
          <PatternField label="Max" value={form.max} placeholder={fmt(pattern.max)} onChange={(v) => setForm((f) => ({ ...f, max: v }))} />
        </div>
        <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', marginBottom: 10 }}>Blank fields are skipped. Apply will overwrite only what you fill in.</div>
        <Btn variant="accent" size="sm" onClick={handleApply}><Icon.Wand /> Apply to {pattern.rows.length} rows</Btn>
      </div>

      {/* Affected rows preview */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <div className="bro-row" style={{ padding: '10px 16px 6px', justifyContent: 'space-between' }}>
          <span style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700 }}>Affected rows ({pattern.rows.length})</span>
          <button className="bro-link" style={{ font: 'var(--epr-font-ui-xs)', background: 'none', border: 'none' }} onClick={() => setShowRows((s) => !s)}>{showRows ? 'Hide' : 'Show'}</button>
        </div>
        {showRows ? (
          <div>
            {Object.entries(byClass).map(([k, rs]) => (
              <div key={k} style={{ padding: '4px 16px 8px' }}>
                <div style={{ font: 'var(--epr-font-ui-xs)', fontWeight: 700, color: 'var(--epr-text-secondary)', marginBottom: 2 }}>{k} <span style={{ color: 'var(--epr-text-tertiary)', fontWeight: 500 }}>({rs.length})</span></div>
                <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', lineHeight: 1.5 }}>
                  {rs.map((r) => r.agreementName.replace(/^Local \d+ /, '')).slice(0, 8).join(' · ')}{rs.length > 8 ? ` · +${rs.length - 8} more` : ''}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}

window.VariantVarianceCanvas = VariantVarianceCanvas;
