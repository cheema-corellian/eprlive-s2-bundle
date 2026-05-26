// VARIANT 5 — Query Bar (Find & Replace style)
// Sticky command bar at the top. Two modes:
//   (a) Quick-suggest chips: auto-detected high-value bulk applies surface as
//       one-click chips ("Set Pension to $9.17 across 247 rows · Apply").
//   (b) Structured query builder: When/Where/Set fields. Targets preview as
//       a chip count, and a faint highlight in the grid below mirrors them.
// The traditional grid (all rows, all benefits, single scrollable table)
// sits beneath it. Edits made in the grid are also live.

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

function VariantQueryBar({ lines, onUpdateLines }) {
  const { BENEFITS, CLASSIFICATIONS, detectPatterns } = window.BRO_DATA;

  // ---- Suggestions: top 5 patterns across all benefits, ranked by row count ----
  const suggestions = React.useMemo(() => {
    const all = [];
    BENEFITS.forEach((b) => {
      const blines = lines.filter((l) => l.benefitId === b.id);
      if (!blines.length) return;
      const ps = detectPatterns(blines);
      if (ps.length > 1) {
        // Mark the minority patterns as "convert to dominant" candidates
        const dominant = ps[0];
        ps.slice(1).forEach((p) => {
          all.push({
            id: `${b.id}::${p.key}::dominant`,
            kind: 'unify',
            benefit: b,
            from: p,
            to: dominant,
            label: `Unify ${b.name}: set ${fmt(p.value, { percent: p.percent })} → ${fmt(dominant.value, { percent: dominant.percent })}`,
            count: p.rows.length,
            rows: p.rows,
            newValue: dominant.value,
          });
        });
      }
      // Also: "bump the dominant by 3%"
      all.push({
        id: `${b.id}::bump3`,
        kind: 'bump',
        benefit: b,
        label: `Apply +3% to all ${ps[0].rows.length} ${b.name} rows at ${fmt(ps[0].value, { percent: ps[0].percent })}`,
        count: ps[0].rows.length,
        rows: ps[0].rows,
        newValue: Math.round(ps[0].value * 1.03 * 100) / 100,
      });
    });
    return all.sort((a, b) => b.count - a.count).slice(0, 5);
  }, [lines]);

  // ---- Query builder state ----
  const [benefitId, setBenefitId] = React.useState('');
  const [classification, setClassification] = React.useState('');
  const [subClass, setSubClass] = React.useState('');
  const [whereOp, setWhereOp] = React.useState('eq'); // eq | any
  const [whereValue, setWhereValue] = React.useState('');
  const [setValue, setSetValue] = React.useState('');
  const [setMin, setSetMin] = React.useState('');
  const [setMax, setSetMax] = React.useState('');

  const targetRows = React.useMemo(() => {
    return lines.filter((l) => {
      if (benefitId && l.benefitId !== benefitId) return false;
      if (classification && l.classification !== classification) return false;
      if (subClass && l.subClass !== subClass) return false;
      if (whereOp === 'eq' && whereValue !== '') {
        const v = parseFloat(whereValue);
        if (isNaN(v)) return false;
        if (Math.abs(l.value - v) > 0.005) return false;
      }
      return true;
    });
  }, [lines, benefitId, classification, subClass, whereOp, whereValue]);

  const applyQuery = () => {
    if (!targetRows.length) return;
    const updates = {};
    targetRows.forEach((r) => {
      const next = { ...r };
      if (setValue !== '' && !isNaN(parseFloat(setValue))) next.value = parseFloat(setValue);
      if (setMin !== '' && !isNaN(parseFloat(setMin))) next.min = parseFloat(setMin);
      if (setMax !== '' && !isNaN(parseFloat(setMax))) next.max = parseFloat(setMax);
      updates[r.id] = next;
    });
    onUpdateLines(updates);
    setSetValue(''); setSetMin(''); setSetMax('');
  };

  const applySuggestion = (sug) => {
    const updates = {};
    sug.rows.forEach((r) => { updates[r.id] = { ...r, value: sug.newValue }; });
    onUpdateLines(updates);
  };

  // Highlighted ids for the preview
  const targetIds = React.useMemo(() => new Set(targetRows.map((r) => r.id)), [targetRows]);

  // ---- Grid rendering ----
  const [gridFilter, setGridFilter] = React.useState('all');
  const visible = gridFilter === 'targets' ? targetRows : gridFilter === 'edited' ? lines.filter((l) => l.value !== l.orig.value) : lines;
  const CAP = 80;
  const renderRows = visible.slice(0, CAP);

  const targetBenefitName = benefitId ? BENEFITS.find((b) => b.id === benefitId)?.name : null;

  return (
    <div className="bro-grow bro-flex-col" style={{ gap: 12, minHeight: 0 }}>
      {/* Suggestions */}
      <div className="bro-card bro-card-pad">
        <div className="bro-row" style={{ gap: 8, marginBottom: 8 }}>
          <span style={{ color: 'var(--epr-accent-800)' }}><Icon.Sparkle /></span>
          <span style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700 }}>Suggested bulk applies</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {suggestions.map((s) => (
            <button key={s.id} className="bro-pattern" style={{ flex: '0 1 auto', minWidth: 0, padding: '8px 12px' }} onClick={() => applySuggestion(s)}>
              <span style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-heading)', fontWeight: 600 }}>{s.label}</span>
              <Badge tone="informative">{s.count}</Badge>
            </button>
          ))}
          {!suggestions.length ? <span style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-tertiary)' }}>No suggestions — all benefits are uniform.</span> : null}
        </div>
      </div>

      {/* Query builder */}
      <div className="bro-card bro-card-pad" style={{ background: 'var(--epr-gray-50)' }}>
        <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700, marginBottom: 8 }}>
          Find & set
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '160px 140px 140px 120px 110px 160px 100px 100px auto', gap: 8, alignItems: 'end' }}>
          <FieldGroup label="Benefit">
            <select className="bro-input" value={benefitId} onChange={(e) => setBenefitId(e.target.value)}>
              <option value="">Any</option>
              {BENEFITS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </FieldGroup>
          <FieldGroup label="Classification">
            <select className="bro-input" value={classification} onChange={(e) => setClassification(e.target.value)}>
              <option value="">Any</option>
              {CLASSIFICATIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FieldGroup>
          <FieldGroup label="Sub-class">
            <select className="bro-input" value={subClass} onChange={(e) => setSubClass(e.target.value)}>
              <option value="">Any</option>
              <option value="Standard">Standard</option>
              <option value="Working Owner">Working Owner</option>
              <option value="Non-Bargaining">Non-Bargaining</option>
            </select>
          </FieldGroup>
          <FieldGroup label="Where value">
            <select className="bro-input" value={whereOp} onChange={(e) => setWhereOp(e.target.value)}>
              <option value="any">is any</option>
              <option value="eq">equals</option>
            </select>
          </FieldGroup>
          <FieldGroup label="">
            <input className="bro-input" disabled={whereOp === 'any'} value={whereValue} onChange={(e) => setWhereValue(e.target.value)} placeholder="0.00" />
          </FieldGroup>
          <FieldGroup label="Set value to">
            <input className="bro-input" value={setValue} onChange={(e) => setSetValue(e.target.value)} placeholder="—" />
          </FieldGroup>
          <FieldGroup label="Min">
            <input className="bro-input" value={setMin} onChange={(e) => setSetMin(e.target.value)} placeholder="—" />
          </FieldGroup>
          <FieldGroup label="Max">
            <input className="bro-input" value={setMax} onChange={(e) => setSetMax(e.target.value)} placeholder="—" />
          </FieldGroup>
          <Btn variant="accent" size="sm" onClick={applyQuery} disabled={!targetRows.length}>
            <Icon.Wand /> Apply to {targetRows.length.toLocaleString()}
          </Btn>
        </div>
        <div className="bro-row" style={{ marginTop: 10, justifyContent: 'space-between' }}>
          <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-secondary)' }}>
            {targetBenefitName ? <strong>{targetBenefitName}</strong> : 'Any benefit'}
            {classification ? <> · {classification}</> : null}
            {subClass ? <> · {subClass}</> : null}
            {whereOp === 'eq' && whereValue ? <> · where value = {whereValue}</> : null}
            <span style={{ color: 'var(--epr-text-tertiary)' }}> → {targetRows.length.toLocaleString()} matches</span>
          </div>
          <div className="bro-row" style={{ gap: 8 }}>
            <Btn variant="quiet" size="sm" onClick={() => { setBenefitId(''); setClassification(''); setSubClass(''); setWhereOp('any'); setWhereValue(''); setSetValue(''); setSetMin(''); setSetMax(''); }}>Clear</Btn>
            <Btn variant="secondary" size="sm" onClick={() => setGridFilter('targets')} disabled={!targetRows.length}>Preview matches</Btn>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="bro-card bro-grow bro-flex-col" style={{ overflow: 'hidden' }}>
        <div className="bro-row" style={{ padding: '8px 12px', borderBottom: '1px solid var(--epr-border-subtle)', gap: 6 }}>
          <button className={`bro-benefit-pill ${gridFilter === 'all' ? 'active' : ''}`} onClick={() => setGridFilter('all')}>All ({lines.length.toLocaleString()})</button>
          <button className={`bro-benefit-pill ${gridFilter === 'targets' ? 'active' : ''}`} onClick={() => setGridFilter('targets')}>Query matches ({targetRows.length.toLocaleString()})</button>
          <button className={`bro-benefit-pill ${gridFilter === 'edited' ? 'active' : ''}`} onClick={() => setGridFilter('edited')}>Edited ({lines.filter((l) => l.value !== l.orig.value).length})</button>
        </div>
        <div style={{ flex: 1, overflow: 'auto' }}>
          <table className="bro-table">
            <colgroup>
              <col style={{ width: '20%' }} />
              <col style={{ width: '16%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: 130 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 110 }} />
            </colgroup>
            <thead>
              <tr>
                <th>Agreement</th>
                <th>Benefit</th>
                <th>Classification · Sub</th>
                <th>Calc</th>
                <th className="num">Value</th>
                <th className="num">Min</th>
                <th className="num">Max</th>
              </tr>
            </thead>
            <tbody>
              {renderRows.map((l) => {
                const isMatch = targetIds.has(l.id);
                const isChanged = l.value !== l.orig.value;
                return (
                  <tr key={l.id} className={isChanged ? 'changed' : isMatch ? 'highlighted' : ''}>
                    <td className="bro-clip" title={l.agreementName}>{l.agreementName.replace(/^Local \d+ /, '')}</td>
                    <td>{l.benefitName}</td>
                    <td className="bro-clip">{l.classification} · <span style={{ color: 'var(--epr-text-tertiary)' }}>{l.subClass}</span></td>
                    <td style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{l.calc}</td>
                    <td className="num">{isChanged ? (
                      <span className="bro-diff-stack">
                        <span className="bro-diff-old">{fmt(l.orig.value, { percent: l.percent })}</span>
                        <span className="bro-diff-new">{fmt(l.value, { percent: l.percent })}</span>
                      </span>
                    ) : fmt(l.value, { percent: l.percent })}</td>
                    <td className="num">{fmt(l.min, { percent: l.percent })}</td>
                    <td className="num">{fmt(l.max, { percent: l.percent })}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length > CAP ? <div style={{ padding: 8, textAlign: 'center', color: 'var(--epr-text-tertiary)', font: 'var(--epr-font-ui-xs)', fontStyle: 'italic' }}>{(visible.length - CAP).toLocaleString()} more rows below (virtualised in production)</div> : null}
        </div>
      </div>
    </div>
  );
}

function FieldGroup({ label, children }) {
  return (
    <div>
      <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--epr-text-tertiary)', fontWeight: 700, marginBottom: 4, minHeight: 14 }}>{label}</div>
      {children}
    </div>
  );
}

window.VariantQueryBar = VariantQueryBar;
