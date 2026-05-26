// VARIANT 4 — Pivot Matrix
// Spreadsheet-style: rows = classifications, columns = benefits. Each cell
// summarises the rate lines at that (classification × benefit × selected
// agreements) intersection: dominant value, mix marker if the cell has
// variance, and an "edited" pip. Click a cell to open a row-level editor
// in a docked drawer. Click a column header for benefit-wide bulk apply.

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

function VariantPivotMatrix({ lines, onUpdateLines }) {
  const { BENEFITS, detectPatterns } = window.BRO_DATA;
  const benefitsWithLines = React.useMemo(() => {
    const present = new Set(lines.map((l) => l.benefitId));
    return BENEFITS.filter((b) => present.has(b.id));
  }, [lines]);

  const classifications = React.useMemo(() => {
    const seen = new Set();
    const order = [];
    lines.forEach((l) => { if (!seen.has(l.classification)) { seen.add(l.classification); order.push(l.classification); } });
    return order;
  }, [lines]);

  // Build cell lookup: cell[`${cls}|${benefit}`] = lines[]
  const cells = React.useMemo(() => {
    const out = {};
    lines.forEach((l) => {
      const k = `${l.classification}|${l.benefitId}`;
      (out[k] = out[k] || []).push(l);
    });
    return out;
  }, [lines]);

  // Drawer state: a focused intersection, or a full-column bulk
  const [focus, setFocus] = React.useState(null); // { type: 'cell' | 'col', cls?, benefitId }

  const closeFocus = () => setFocus(null);

  return (
    <div className="bro-grow bro-flex" style={{ gap: 12, minHeight: 0 }}>
      {/* Matrix */}
      <div className="bro-card bro-grow bro-flex-col" style={{ overflow: 'hidden', minWidth: 0 }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--epr-border-subtle)' }}>
          <div className="bro-row" style={{ justifyContent: 'space-between' }}>
            <div>
              <div className="bro-row" style={{ gap: 8 }}>
                <span style={{ font: 'var(--epr-font-heading-xs)' }}>Rates matrix</span>
                <Badge tone="neutral">{classifications.length} × {benefitsWithLines.length}</Badge>
                <Badge tone="informative">{lines.length.toLocaleString()} rate lines</Badge>
              </div>
              <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', marginTop: 4 }}>Classifications down, benefits across. Click a cell to edit one intersection, or a column header to bulk-edit a whole benefit.</div>
            </div>
            <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>
              <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--epr-positive-700)', marginRight: 4 }} /> edited
              <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--epr-notice-500)', marginLeft: 12, marginRight: 4 }} /> mixed values
            </div>
          </div>
        </div>

        <div style={{ flex: 1, overflow: 'auto' }}>
          <table className="bro-table" style={{ tableLayout: 'fixed', minWidth: 200 + benefitsWithLines.length * 110 }}>
            <colgroup>
              <col style={{ width: 200 }} />
              {benefitsWithLines.map((b) => <col key={b.id} style={{ width: 110 }} />)}
            </colgroup>
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, background: 'var(--epr-gray-50)', zIndex: 2 }}>Classification</th>
                {benefitsWithLines.map((b) => (
                  <th key={b.id} className="num" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => setFocus({ type: 'col', benefitId: b.id })}>
                    <div className="bro-row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                      <span title={`Bulk-edit ${b.name}`}>{b.name}</span>
                      <span style={{ color: 'var(--epr-accent-800)' }}><Icon.Wand size={10} /></span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {classifications.map((cls) => (
                <tr key={cls}>
                  <td style={{ position: 'sticky', left: 0, background: 'var(--epr-base)', fontWeight: 600, zIndex: 1, borderRight: '1px solid var(--epr-border-subtle)' }}>{cls}</td>
                  {benefitsWithLines.map((b) => {
                    const cellLines = cells[`${cls}|${b.id}`] || [];
                    const isFocused = focus?.type === 'cell' && focus.cls === cls && focus.benefitId === b.id;
                    return (
                      <MatrixCell
                        key={b.id}
                        cellLines={cellLines}
                        benefit={b}
                        isFocused={isFocused}
                        onClick={() => cellLines.length && setFocus({ type: 'cell', cls, benefitId: b.id })}
                      />
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer */}
      <div className="bro-card bro-flex-col" style={{ width: 380, flexShrink: 0, overflow: 'hidden' }}>
        {focus ? (
          <MatrixDrawer
            key={`${focus.type}-${focus.cls || ''}-${focus.benefitId}`}
            focus={focus}
            lines={lines}
            onApply={onUpdateLines}
            onClose={closeFocus}
          />
        ) : (
          <div style={{ padding: 24, color: 'var(--epr-text-tertiary)', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', gap: 12 }}>
            <span style={{ color: 'var(--epr-gray-400)' }}><Icon.Grid size={24} /></span>
            <div>
              <div style={{ font: 'var(--epr-font-ui)', fontWeight: 600, color: 'var(--epr-text-heading)', marginBottom: 4 }}>Pick a cell or column</div>
              <div style={{ font: 'var(--epr-font-ui-sm)' }}>Cells edit one classification × benefit; column headers bulk-edit a benefit across every classification.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MatrixCell({ cellLines, benefit, isFocused, onClick }) {
  if (!cellLines.length) return <td style={{ background: 'var(--epr-gray-50)', textAlign: 'center', color: 'var(--epr-gray-400)' }}>—</td>;
  const values = Array.from(new Set(cellLines.map((l) => l.value.toFixed(4))));
  const mixed = values.length > 1;
  const edited = cellLines.some((l) => l.value !== l.orig.value || l.min !== l.orig.min || l.max !== l.orig.max);
  const dominantValue = cellLines.sort((a, b) => 0)[0].value;
  return (
    <td className="num editable-cell" onClick={onClick} style={{ background: isFocused ? 'var(--epr-accent-100)' : edited ? 'var(--epr-positive-100)' : undefined, position: 'relative', cursor: 'pointer' }}>
      <div className="bro-row" style={{ justifyContent: 'flex-end', gap: 4, fontVariantNumeric: 'tabular-nums' }}>
        {edited ? <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--epr-positive-700)' }} /> : null}
        {mixed ? <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--epr-notice-500)' }} /> : null}
        <span>{fmt(dominantValue, { percent: benefit.type === 'percent' })}</span>
      </div>
      <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)', textAlign: 'right' }}>{mixed ? `${values.length} values · ${cellLines.length} rows` : `${cellLines.length} row${cellLines.length === 1 ? '' : 's'}`}</div>
    </td>
  );
}

function MatrixDrawer({ focus, lines, onApply, onClose }) {
  const { BENEFITS, detectPatterns } = window.BRO_DATA;
  const benefit = BENEFITS.find((b) => b.id === focus.benefitId);
  const targetLines = lines.filter((l) =>
    l.benefitId === focus.benefitId && (focus.type === 'col' || l.classification === focus.cls)
  );
  const patterns = detectPatterns(targetLines);
  const [activeKey, setActiveKey] = React.useState(patterns[0]?.key);
  const active = patterns.find((p) => p.key === activeKey) || patterns[0];
  const [form, setForm] = React.useState({ value: '', min: '', max: '' });
  React.useEffect(() => { setForm({ value: '', min: '', max: '' }); }, [activeKey, focus.benefitId, focus.cls]);

  const targetRows = focus.type === 'col' ? targetLines : (active?.rows || []);

  const apply = (scope) => {
    const rows = scope === 'all' ? targetLines : (active?.rows || []);
    const updates = {};
    rows.forEach((r) => {
      const next = { ...r };
      if (form.value !== '' && !isNaN(parseFloat(form.value))) next.value = parseFloat(form.value);
      if (form.min !== '' && !isNaN(parseFloat(form.min))) next.min = parseFloat(form.min);
      if (form.max !== '' && !isNaN(parseFloat(form.max))) next.max = parseFloat(form.max);
      updates[r.id] = next;
    });
    onApply(updates);
  };

  return (
    <>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--epr-border-subtle)', background: 'var(--epr-accent-100)' }}>
        <div className="bro-row" style={{ justifyContent: 'space-between' }}>
          <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-accent-1000)', fontWeight: 700 }}>
            {focus.type === 'col' ? `Bulk · entire ${benefit.name} column` : `Cell · ${focus.cls} × ${benefit.name}`}
          </div>
          <Btn variant="quiet" size="sm" icon onClick={onClose} ariaLabel="Close"><Icon.X /></Btn>
        </div>
        <div style={{ font: 'var(--epr-font-heading-sm)', marginTop: 4 }}>{benefit.name}</div>
        <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{targetLines.length} row{targetLines.length === 1 ? '' : 's'} · {patterns.length} pattern{patterns.length === 1 ? '' : 's'} · {benefit.calc}</div>
      </div>

      {/* Patterns */}
      <div style={{ padding: 10, borderBottom: '1px solid var(--epr-border-subtle)', overflowY: 'auto', maxHeight: 220 }}>
        {patterns.map((p) => {
          const isActive = p.key === activeKey;
          return (
            <button key={p.key} className={`bro-pattern ${isActive ? 'active' : ''}`} onClick={() => setActiveKey(p.key)} style={{ marginBottom: 6 }}>
              <div className="bro-pattern-value">{fmt(p.value, { percent: p.percent })}</div>
              <div className="bro-pattern-meta">
                <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>Min: {fmt(p.min)} · Max: {fmt(p.max)}</div>
              </div>
              <div className="bro-pattern-count">{p.rows.length}</div>
            </button>
          );
        })}
      </div>

      {/* Form + apply */}
      <div style={{ padding: 14 }}>
        <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700, marginBottom: 8 }}>New values</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
          <PatternField label="Value" value={form.value} placeholder={active ? fmt(active.value, { percent: active.percent }) : '—'} onChange={(v) => setForm((f) => ({ ...f, value: v }))} percent={active?.percent} />
          <PatternField label="Min" value={form.min} placeholder={active ? fmt(active.min) : '—'} onChange={(v) => setForm((f) => ({ ...f, min: v }))} />
          <PatternField label="Max" value={form.max} placeholder={active ? fmt(active.max) : '—'} onChange={(v) => setForm((f) => ({ ...f, max: v }))} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn variant="accent" size="sm" onClick={() => apply('pattern')} disabled={!active}><Icon.Wand /> Apply to pattern ({active?.rows.length || 0})</Btn>
          <Btn variant="secondary" size="sm" onClick={() => apply('all')}>All in cell ({targetLines.length})</Btn>
        </div>
      </div>
    </>
  );
}

window.VariantPivotMatrix = VariantPivotMatrix;
