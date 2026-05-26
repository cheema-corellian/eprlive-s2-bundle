// VARIANT 2 — All-Benefits Stacked
// Every benefit visible at once as a section. No pill switching, no
// "review each one" gate. Each section header shows row count, variance
// chip, and an inline "Bulk apply" expander. The expander reveals a tiny
// pattern picker + form inside the section — never leaves the page.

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

function VariantStackedBenefits({ lines, onUpdateLines }) {
  const { BENEFITS, detectPatterns } = window.BRO_DATA;
  const byBenefit = React.useMemo(() => {
    const out = {};
    BENEFITS.forEach((b) => { out[b.id] = []; });
    lines.forEach((l) => { (out[l.benefitId] = out[l.benefitId] || []).push(l); });
    return out;
  }, [lines]);
  const benefitsWithLines = BENEFITS.filter((b) => byBenefit[b.id]?.length);

  const [openBenefit, setOpenBenefit] = React.useState(benefitsWithLines[0]?.id || null);
  const [bulkBenefit, setBulkBenefit] = React.useState(null);

  return (
    <div className="bro-grow bro-flex-col" style={{ overflow: 'auto', gap: 10 }}>
      {benefitsWithLines.map((b) => {
        const blines = byBenefit[b.id];
        const patterns = detectPatterns(blines);
        const isOpen = openBenefit === b.id;
        const isBulk = bulkBenefit === b.id;
        const editedCount = blines.filter((l) => l.value !== l.orig.value || l.min !== l.orig.min || l.max !== l.orig.max).length;
        return (
          <div key={b.id} className="bro-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: isOpen ? 'var(--epr-gray-50)' : 'var(--epr-base)', borderBottom: isOpen ? '1px solid var(--epr-border-subtle)' : 'none' }} onClick={() => setOpenBenefit(isOpen ? null : b.id)}>
              <span style={{ color: 'var(--epr-text-tertiary)', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 150ms' }}><Icon.ChevronRight /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="bro-row" style={{ gap: 8 }}>
                  <div style={{ font: 'var(--epr-font-heading-xs)', color: 'var(--epr-text-heading)' }}>{b.name}</div>
                  <Badge tone="neutral">{blines.length.toLocaleString()} rows</Badge>
                  {patterns.length > 1 ? <Badge tone="informative"><Icon.Sparkle size={10} /> {patterns.length} patterns</Badge> : <Badge tone="positive">uniform</Badge>}
                  {editedCount > 0 ? <Badge tone="positive">{editedCount} edited</Badge> : null}
                </div>
                <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', marginTop: 2 }}>
                  {b.calc} · {b.type === 'percent' ? 'Percent' : 'Money'}{patterns.length > 1 ? ` · dominant ${fmt(patterns[0].value, { percent: patterns[0].percent })} (${patterns[0].rows.length} rows)` : ''}
                </div>
              </div>
              {/* Wrap in a click-stopper span: S2's onPress doesn't expose
                  the underlying DOM event, so we stop bubbling here so the
                  row's onClick (toggle expand) doesn't also fire. */}
              <span onClick={(e) => e.stopPropagation()} style={{ display: 'inline-flex' }}>
                <Btn variant={isBulk && isOpen ? 'accent' : 'secondary'} size="sm" onClick={() => { setOpenBenefit(b.id); setBulkBenefit(isBulk && isOpen ? null : b.id); }}>
                  <Icon.Wand /> Bulk apply
                </Btn>
              </span>
            </div>

            {isOpen ? (
              <>
                {isBulk ? <InlineBulkBar lines={blines} patterns={patterns} onApply={onUpdateLines} onClose={() => setBulkBenefit(null)} /> : null}
                <StackedMiniGrid lines={blines} onUpdateLines={onUpdateLines} />
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function InlineBulkBar({ lines, patterns, onApply, onClose }) {
  const [activeKey, setActiveKey] = React.useState(patterns[0]?.key);
  const active = patterns.find((p) => p.key === activeKey);
  const [form, setForm] = React.useState({ value: '', min: '', max: '' });
  React.useEffect(() => { if (active) setForm({ value: '', min: '', max: '' }); }, [activeKey]);

  if (!active) return null;
  const handleApply = () => {
    const updates = {};
    active.rows.forEach((r) => {
      const next = { ...r };
      if (form.value !== '' && !isNaN(parseFloat(form.value))) next.value = parseFloat(form.value);
      if (form.min !== '' && !isNaN(parseFloat(form.min))) next.min = parseFloat(form.min);
      if (form.max !== '' && !isNaN(parseFloat(form.max))) next.max = parseFloat(form.max);
      updates[r.id] = next;
    });
    onApply(updates);
    setForm({ value: '', min: '', max: '' });
  };

  return (
    <div style={{ background: 'var(--epr-accent-100)', borderBottom: '1px solid var(--epr-accent-300)', padding: 14 }}>
      <div className="bro-row" style={{ gap: 8, marginBottom: 10, justifyContent: 'space-between' }}>
        <div className="bro-row" style={{ gap: 6 }}>
          <span style={{ color: 'var(--epr-accent-900)' }}><Icon.Sparkle /></span>
          <span style={{ font: 'var(--epr-font-ui-sm)', fontWeight: 700, color: 'var(--epr-accent-1000)' }}>Bulk apply by pattern</span>
        </div>
        <Btn variant="quiet" size="sm" onClick={onClose} icon ariaLabel="Close"><Icon.X /></Btn>
      </div>

      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        {/* Pattern carousel (horizontal scroll) */}
        <div style={{ flex: 1, minWidth: 0, overflowX: 'auto', paddingBottom: 4, display: 'flex', gap: 6 }}>
          {patterns.map((p) => {
            const isActive = p.key === activeKey;
            return (
              <button key={p.key} className={`bro-pattern ${isActive ? 'active' : ''}`} onClick={() => setActiveKey(p.key)} style={{ flexShrink: 0, minWidth: 180 }}>
                <div className="bro-pattern-value" style={{ font: 'var(--epr-font-ui)', fontWeight: 700 }}>{fmt(p.value, { percent: p.percent })}</div>
                <div className="bro-pattern-count">{p.rows.length} rows</div>
              </button>
            );
          })}
        </div>

        {/* Form */}
        <div style={{ width: 360, flexShrink: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, alignItems: 'end' }}>
          <PatternField label="Value" value={form.value} placeholder={fmt(active.value, { percent: active.percent })} onChange={(v) => setForm((f) => ({ ...f, value: v }))} percent={active.percent} />
          <PatternField label="Min" value={form.min} placeholder={fmt(active.min)} onChange={(v) => setForm((f) => ({ ...f, min: v }))} />
          <PatternField label="Max" value={form.max} placeholder={fmt(active.max)} onChange={(v) => setForm((f) => ({ ...f, max: v }))} />
          <Btn variant="accent" size="sm" onClick={handleApply}><Icon.Wand /> {active.rows.length}</Btn>
        </div>
      </div>
    </div>
  );
}

function StackedMiniGrid({ lines, onUpdateLines }) {
  const CAP = 30;
  const renderRows = lines.slice(0, CAP);
  const editVal = (line, key, str) => {
    const v = str === '' ? null : parseFloat(str);
    if (str !== '' && isNaN(v)) return;
    onUpdateLines({ [line.id]: { ...line, [key]: v } });
  };
  return (
    <div style={{ maxHeight: 420, overflow: 'auto' }}>
      <table className="bro-table">
        <colgroup>
          <col style={{ width: '28%' }} />
          <col style={{ width: '22%' }} />
          <col style={{ width: 100 }} />
          <col style={{ width: 120 }} />
          <col style={{ width: 100 }} />
          <col style={{ width: 100 }} />
        </colgroup>
        <thead>
          <tr>
            <th>Agreement</th>
            <th>Classification · Sub</th>
            <th>Union</th>
            <th className="num">Value</th>
            <th className="num">Min</th>
            <th className="num">Max</th>
          </tr>
        </thead>
        <tbody>
          {renderRows.map((l) => {
            const valueChanged = l.value !== l.orig.value;
            return (
              <tr key={l.id} className={valueChanged ? 'changed' : ''}>
                <td className="bro-clip" title={l.agreementName}>{l.agreementName.replace(/^Local \d+ /, '')}</td>
                <td className="bro-clip">{l.classification} · <span style={{ color: 'var(--epr-text-tertiary)' }}>{l.subClass}</span></td>
                <td>{l.union}</td>
                <td className="num"><MiniInput value={l.value} percent={l.percent} onChange={(s) => editVal(l, 'value', s)} /></td>
                <td className="num"><MiniInput value={l.min}   percent={l.percent} onChange={(s) => editVal(l, 'min', s)} /></td>
                <td className="num"><MiniInput value={l.max}   percent={l.percent} onChange={(s) => editVal(l, 'max', s)} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {lines.length > CAP ? <div style={{ padding: 8, textAlign: 'center', color: 'var(--epr-text-tertiary)', font: 'var(--epr-font-ui-xs)', fontStyle: 'italic' }}>{(lines.length - CAP).toLocaleString()} more rows below (virtualised in production)</div> : null}
    </div>
  );
}

function MiniInput({ value, percent, onChange }) {
  const [local, setLocal] = React.useState(value === null ? '' : value.toString());
  React.useEffect(() => { setLocal(value === null ? '' : value.toString()); }, [value]);
  return (
    <input
      className="bro-input bro-input-money"
      style={{ padding: '4px 8px', textAlign: 'right', width: '100%', paddingLeft: percent ? 8 : 18 }}
      value={local}
      placeholder="—"
      inputMode="decimal"
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => onChange(local)}
      onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
    />
  );
}

window.VariantStackedBenefits = VariantStackedBenefits;
window.MiniInput = MiniInput;
