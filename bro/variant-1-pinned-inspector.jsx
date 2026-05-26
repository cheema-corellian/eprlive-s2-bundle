// VARIANT 1 — Pinned Pattern Inspector
// Spectrum-clean. Replaces the blurring modal with a persistent right-side
// pattern inspector. Benefits live in a left rail (always visible — no pills,
// no "must touch each one" gate). Selecting a pattern highlights its rows
// live in the grid. Applying never closes anything: you keep flowing.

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

function VariantPinnedInspector({ lines, onUpdateLines }) {
  const { BENEFITS, detectPatterns } = window.BRO_DATA;
  // First non-empty benefit
  const benefitsWithLines = React.useMemo(() => {
    const cnt = {};
    lines.forEach((l) => { cnt[l.benefitId] = (cnt[l.benefitId] || 0) + 1; });
    return BENEFITS.filter((b) => cnt[b.id]);
  }, [lines]);
  const [activeBenefit, setActiveBenefit] = React.useState(benefitsWithLines[0]?.id || 'gw');
  const [activePattern, setActivePattern] = React.useState(null);
  const [classFilter, setClassFilter] = React.useState('all');

  const benefitLines = React.useMemo(() => lines.filter((l) => l.benefitId === activeBenefit), [lines, activeBenefit]);
  const patterns = React.useMemo(() => detectPatterns(benefitLines), [benefitLines]);

  // When we switch benefit, default to dominant pattern
  React.useEffect(() => {
    if (patterns.length) setActivePattern(patterns[0].key);
  }, [activeBenefit]); // eslint-disable-line

  const activePatternObj = patterns.find((p) => p.key === activePattern);
  const targetRowIds = React.useMemo(() => new Set((activePatternObj?.rows || []).map((r) => r.id)), [activePatternObj]);

  // Per-benefit edited counts (for left rail badge)
  const editedByBenefit = React.useMemo(() => {
    const out = {};
    lines.forEach((l) => {
      if (l.value !== l.orig.value || l.min !== l.orig.min || l.max !== l.orig.max) {
        out[l.benefitId] = (out[l.benefitId] || 0) + 1;
      }
    });
    return out;
  }, [lines]);

  // Pattern form state — controlled, resets when active pattern changes
  const [form, setForm] = React.useState({ value: '', min: '', max: '' });
  React.useEffect(() => {
    if (activePatternObj) setForm({ value: activePatternObj.value.toString(), min: '', max: '' });
  }, [activePattern]); // eslint-disable-line

  const applyPattern = () => {
    const updates = {};
    (activePatternObj?.rows || []).forEach((r) => {
      const next = { ...r };
      if (form.value !== '' && !isNaN(parseFloat(form.value))) next.value = parseFloat(form.value);
      if (form.min !== '' && !isNaN(parseFloat(form.min))) next.min = parseFloat(form.min);
      if (form.max !== '' && !isNaN(parseFloat(form.max))) next.max = parseFloat(form.max);
      updates[r.id] = next;
    });
    onUpdateLines(updates);
  };

  const classifications = React.useMemo(() => ['all', ...Array.from(new Set(benefitLines.map((l) => l.classification)))], [benefitLines]);
  const gridLines = classFilter === 'all' ? benefitLines : benefitLines.filter((l) => l.classification === classFilter);
  const RENDER_CAP = 80;
  const renderRows = gridLines.slice(0, RENDER_CAP);

  return (
    <div className="bro-grow bro-flex" style={{ gap: 12, minHeight: 0 }}>
      {/* Left rail — benefits */}
      <div className="bro-card bro-flex-col" style={{ width: 220, flexShrink: 0, overflow: 'hidden' }}>
        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--epr-border-subtle)' }}>
          <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700 }}>Benefits</div>
          <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-tertiary)', marginTop: 2 }}>{benefitsWithLines.length} in scope</div>
        </div>
        <div style={{ overflow: 'auto', flex: 1 }}>
          {benefitsWithLines.map((b) => {
            const edited = editedByBenefit[b.id] || 0;
            const isActive = b.id === activeBenefit;
            return (
              <button key={b.id}
                onClick={() => setActiveBenefit(b.id)}
                style={{
                  width: '100%', textAlign: 'left', padding: '10px 14px', border: 'none', background: isActive ? 'var(--epr-accent-100)' : 'transparent',
                  borderLeft: isActive ? '3px solid var(--epr-accent-800)' : '3px solid transparent',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                }}>
                <span style={{ font: 'var(--epr-font-ui-sm)', fontWeight: isActive ? 700 : 500, color: 'var(--epr-text-heading)' }}>{b.name}</span>
                {edited > 0 ? <Badge tone="positive">{edited}</Badge> : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center — grid */}
      <div className="bro-card bro-grow bro-flex-col" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--epr-border-subtle)' }}>
          <div className="bro-row" style={{ justifyContent: 'space-between' }}>
            <div>
              <div className="bro-row" style={{ gap: 8 }}>
                <div style={{ font: 'var(--epr-font-heading-xs)', color: 'var(--epr-text-heading)' }}>{benefitsWithLines.find((b) => b.id === activeBenefit)?.name}</div>
                <Badge tone="neutral">{benefitLines.length.toLocaleString()} rows</Badge>
                <Badge tone="informative">{patterns.length} pattern{patterns.length === 1 ? '' : 's'}</Badge>
              </div>
              <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', marginTop: 4 }}>
                Calc method: {benefitLines[0]?.calc}
              </div>
            </div>
            <div className="bro-row" style={{ gap: 6 }}>
              <select className="bro-input" style={{ width: 160 }} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                {classifications.map((c) => <option key={c} value={c}>{c === 'all' ? 'All classifications' : c}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="bro-grow" style={{ overflow: 'auto' }}>
          <table className="bro-table">
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 110 }} />
            </colgroup>
            <thead>
              <tr>
                <th>Agreement</th>
                <th>Classification · Sub</th>
                <th>Calc</th>
                <th className="num">Value</th>
                <th className="num">Min</th>
                <th className="num">Max</th>
              </tr>
            </thead>
            <tbody>
              {renderRows.map((l) => {
                const isTarget = targetRowIds.has(l.id);
                const isEdited = l.value !== l.orig.value || l.min !== l.orig.min || l.max !== l.orig.max;
                return (
                  <tr key={l.id} className={isTarget ? 'highlighted' : ''}>
                    <td className="bro-clip" title={l.agreementName}>{l.agreementName.replace(/^Local \d+ /, '')}</td>
                    <td className="bro-clip">{l.classification} <span style={{ color: 'var(--epr-text-tertiary)' }}>· {l.subClass}</span></td>
                    <td style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{l.calc}</td>
                    <td className="num">
                      {isEdited && l.value !== l.orig.value ? (
                        <span className="bro-diff-stack">
                          <span className="bro-diff-old">{fmt(l.orig.value, { percent: l.percent })}</span>
                          <span className="bro-diff-new">{fmt(l.value, { percent: l.percent })}</span>
                        </span>
                      ) : fmt(l.value, { percent: l.percent })}
                    </td>
                    <td className="num">{fmt(l.min, { percent: l.percent })}</td>
                    <td className="num">{fmt(l.max, { percent: l.percent })}</td>
                  </tr>
                );
              })}
              {gridLines.length > RENDER_CAP ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 8, color: 'var(--epr-text-tertiary)', font: 'var(--epr-font-ui-xs)', fontStyle: 'italic' }}>{(gridLines.length - RENDER_CAP).toLocaleString()} more rows below (virtualised in production)</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right rail — patterns + form */}
      <div className="bro-card bro-flex-col" style={{ width: 360, flexShrink: 0, overflow: 'hidden' }}>
        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--epr-border-subtle)' }}>
          <div className="bro-row" style={{ gap: 6 }}>
            <span style={{ color: 'var(--epr-accent-800)' }}><Icon.Sparkle /></span>
            <span style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700 }}>Variance patterns</span>
          </div>
          <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-secondary)', marginTop: 4 }}>
            {patterns.length} pattern{patterns.length === 1 ? '' : 's'} detected. Click one to highlight its rows.
          </div>
        </div>

        <div style={{ overflow: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
          {patterns.map((p) => {
            const isActive = p.key === activePattern;
            return (
              <button key={p.key} className={`bro-pattern ${isActive ? 'active' : ''}`} onClick={() => setActivePattern(p.key)}>
                <div className="bro-pattern-value">{fmt(p.value, { percent: p.percent })}</div>
                <div className="bro-pattern-meta">
                  <div className="bro-pattern-row1">
                    <span style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{p.calc}</span>
                  </div>
                  <div className="bro-pattern-row2">Min: {fmt(p.min)} · Max: {fmt(p.max)}</div>
                </div>
                <div className="bro-pattern-count">{p.rows.length} row{p.rows.length === 1 ? '' : 's'}</div>
              </button>
            );
          })}
        </div>

        {/* Form */}
        {activePatternObj ? (
          <div style={{ padding: 14, borderTop: '1px solid var(--epr-border-subtle)', background: 'var(--epr-gray-50)' }}>
            <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700, marginBottom: 8 }}>Update {activePatternObj.rows.length} matched row{activePatternObj.rows.length === 1 ? '' : 's'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
              <PatternField label="Value" value={form.value} placeholder={fmt(activePatternObj.value, { percent: activePatternObj.percent })} onChange={(v) => setForm((f) => ({ ...f, value: v }))} percent={activePatternObj.percent} />
              <PatternField label="Min"   value={form.min}   placeholder={fmt(activePatternObj.min)}   onChange={(v) => setForm((f) => ({ ...f, min: v }))} />
              <PatternField label="Max"   value={form.max}   placeholder={fmt(activePatternObj.max)}   onChange={(v) => setForm((f) => ({ ...f, max: v }))} />
            </div>
            <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', marginBottom: 10 }}>
              Leave a field blank to skip it. Rows stay individually editable in the grid.
            </div>
            <Btn variant="accent" onClick={applyPattern} size="sm"><Icon.Wand /> Apply to {activePatternObj.rows.length} rows</Btn>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PatternField({ label, value, placeholder, onChange, percent }) {
  return (
    <div>
      <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--epr-text-tertiary)', fontWeight: 700, marginBottom: 4 }}>{label}</div>
      <div className="bro-input-wrap">
        <span className="bro-input-prefix">{percent ? '%' : '$'}</span>
        <input className="bro-input bro-input-money" inputMode="decimal" value={value} placeholder={placeholder.replace(/[$%—]/g, '').trim() || '—'} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

window.VariantPinnedInspector = VariantPinnedInspector;
window.PatternField = PatternField;
