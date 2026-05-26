// Step 3 — Review changes (with struck-through old / new below diff)
// + atomic save action + success state.

import React from "react";

// Lazy lookups against window.X. Babel-standalone with multiple
// text/babel data-type="module" scripts may execute their bodies out
// of document order, so we can't destructure at load time — by then
// the producers may not have assigned to window yet. These wrappers
// resolve at render time (when components are actually called), by
// which point tryMount has waited for every window.* to be set.
const Icon = new Proxy({}, { get: (_, k) => window.Icon && window.Icon[k] });
const Btn = (...a) => window.Btn(...a);
const fmt = (...a) => window.fmt(...a);

function ReviewStep({ lines, workMonth, onBack, onSave, isSaving, onCancel }) {
  const { BENEFITS, AGREEMENTS } = window.BRO_DATA;
  const [filter, setFilter] = React.useState('changed');
  const [benefitFilter, setBenefitFilter] = React.useState('all');

  const changedLines = lines.filter((l) =>
    l.value !== l.orig.value || l.min !== l.orig.min || l.max !== l.orig.max
  );

  // Summary by benefit & by agreement
  const byBenefit = {};
  changedLines.forEach((l) => {
    byBenefit[l.benefitId] = byBenefit[l.benefitId] || { name: l.benefitName, count: 0, agreements: new Set() };
    byBenefit[l.benefitId].count++;
    byBenefit[l.benefitId].agreements.add(l.agreementId);
  });
  const benefitSummary = Object.entries(byBenefit).map(([id, v]) => ({ id, ...v, agreements: v.agreements.size }));

  let visible = filter === 'changed' ? changedLines : filter === 'unchanged' ? lines.filter((l) => !changedLines.includes(l)) : lines;
  if (benefitFilter !== 'all') visible = visible.filter((l) => l.benefitId === benefitFilter);

  // Limit rendering for perf
  const RENDER_CAP = 200;
  const renderRows = visible.slice(0, RENDER_CAP);
  const truncated = visible.length > RENDER_CAP;

  const totalAgreements = new Set(changedLines.map((l) => l.agreementId)).size;
  const totalBenefits = Object.keys(byBenefit).length;

  return (
    <div className="bro-flex-col bro-grow" style={{ gap: 16 }}>
      {/* Summary */}
      <div className="bro-card bro-card-pad">
        <div className="bro-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ font: 'var(--epr-font-heading-xs)', color: 'var(--epr-text-heading)' }}>You are about to save {changedLines.length.toLocaleString()} rate change{changedLines.length === 1 ? '' : 's'}</div>
            <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-tertiary)', marginTop: 4 }}>
              Across {totalAgreements} agreement{totalAgreements === 1 ? '' : 's'} · {totalBenefits} benefit{totalBenefits === 1 ? '' : 's'} · Work month <strong style={{ color: 'var(--epr-text-secondary)' }}>{workMonth}</strong> · Saved atomically (all-or-none)
            </div>
          </div>
          <div className="bro-row" style={{ gap: 8 }}>
            <Btn variant="secondary" size="sm"><Icon.Download /> Export CSV</Btn>
          </div>
        </div>

        {benefitSummary.length > 0 ? (
          <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button className={`bro-benefit-pill ${benefitFilter === 'all' ? 'active' : ''}`} onClick={() => setBenefitFilter('all')}>All ({changedLines.length})</button>
            {benefitSummary.sort((a, b) => b.count - a.count).map((b) => (
              <button key={b.id} className={`bro-benefit-pill ${benefitFilter === b.id ? 'active' : ''}`} onClick={() => setBenefitFilter(b.id)}>
                {b.name} <span style={{ opacity: 0.7, marginLeft: 4 }}>({b.count})</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Table */}
      <div className="bro-card bro-grow bro-flex-col" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--epr-border-subtle)' }} className="bro-row">
          <div className="bro-row" style={{ gap: 8 }}>
            {['changed', 'unchanged', 'all'].map((f) => (
              <button key={f} className={`bro-benefit-pill ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)} style={{ textTransform: 'capitalize' }}>
                {f === 'all' ? 'All rows' : f} {f === 'changed' ? `(${changedLines.length})` : f === 'unchanged' ? `(${lines.length - changedLines.length})` : `(${lines.length})`}
              </button>
            ))}
          </div>
          <div className="bro-grow" />
          <div style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>
            {truncated ? `Showing first ${RENDER_CAP.toLocaleString()} of ${visible.length.toLocaleString()}` : `${visible.length.toLocaleString()} row${visible.length === 1 ? '' : 's'}`}
          </div>
        </div>

        <div className="bro-grow" style={{ overflow: 'auto' }}>
          <table className="bro-table">
            <colgroup>
              <col style={{ width: '20%' }} />
              <col style={{ width: 100 }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: 130 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 120 }} />
              <col style={{ width: 120 }} />
              <col style={{ width: 120 }} />
            </colgroup>
            <thead>
              <tr>
                <th>Agreement</th>
                <th>Union</th>
                <th>Classification · Sub</th>
                <th>Benefit</th>
                <th>Calc</th>
                <th className="num">Value</th>
                <th className="num">Min</th>
                <th className="num">Max</th>
              </tr>
            </thead>
            <tbody>
              {renderRows.map((l) => {
                const valueChanged = l.value !== l.orig.value;
                const minChanged = l.min !== l.orig.min;
                const maxChanged = l.max !== l.orig.max;
                const anyChange = valueChanged || minChanged || maxChanged;
                return (
                  <tr key={l.id} className={anyChange ? 'changed' : ''}>
                    <td className="bro-clip" title={l.agreementName}>{l.agreementName.replace(/^Local \d+ /, '')}</td>
                    <td>{l.union}</td>
                    <td className="bro-clip">{l.classification}<span style={{ color: 'var(--epr-text-tertiary)' }}> · {l.subClass}</span></td>
                    <td>{l.benefitName}</td>
                    <td style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-text-tertiary)' }}>{l.calc}</td>
                    <td className="num"><DiffCell oldVal={l.orig.value} newVal={l.value} percent={l.percent} changed={valueChanged} /></td>
                    <td className="num"><DiffCell oldVal={l.orig.min} newVal={l.min} percent={l.percent} changed={minChanged} /></td>
                    <td className="num"><DiffCell oldVal={l.orig.max} newVal={l.max} percent={l.percent} changed={maxChanged} /></td>
                  </tr>
                );
              })}
              {visible.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--epr-text-tertiary)' }}>No rows match.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="bro-row" style={{ justifyContent: 'space-between' }}>
        <div className="bro-row" style={{ gap: 8 }}>
          <Btn variant="quiet" onClick={onCancel}>Cancel</Btn>
          <Btn variant="secondary" onClick={onBack}><Icon.ArrowLeft /> Back to rates</Btn>
        </div>
        <Btn variant="positive" onClick={onSave} disabled={changedLines.length === 0 || isSaving}>
          {isSaving ? 'Saving…' : `Save ${changedLines.length.toLocaleString()} change${changedLines.length === 1 ? '' : 's'}`}
        </Btn>
      </div>
    </div>
  );
}

function DiffCell({ oldVal, newVal, percent, changed }) {
  if (oldVal === null && newVal === null) return <span style={{ color: 'var(--epr-text-tertiary)' }}>—</span>;
  if (!changed) return <span>{fmt(newVal, { percent })}</span>;
  return (
    <span className="bro-diff-stack">
      <span className="bro-diff-old">{fmt(oldVal, { percent })}</span>
      <span className="bro-diff-new">{fmt(newVal, { percent })}</span>
    </span>
  );
}

// ---------- Success ----------
function SuccessStep({ savedCount, agreementCount, benefitCount, workMonth, onNewRun, onExit }) {
  return (
    <div className="bro-flex-col bro-grow" style={{ alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <div className="bro-card" style={{ maxWidth: 560, padding: 32, textAlign: 'center' }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--epr-positive-200)', color: 'var(--epr-positive-800)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <Icon.Check size={28} />
        </div>
        <h2 style={{ font: 'var(--epr-font-heading)', marginBottom: 8 }}>Rate changes saved</h2>
        <div style={{ font: 'var(--epr-font-body)', color: 'var(--epr-text-secondary)', marginBottom: 20 }}>
          {savedCount.toLocaleString()} rate change{savedCount === 1 ? '' : 's'} committed across {agreementCount} agreement{agreementCount === 1 ? '' : 's'} and {benefitCount} benefit{benefitCount === 1 ? '' : 's'} for <strong>{workMonth}</strong>.
        </div>
        <div className="bro-row" style={{ justifyContent: 'center', gap: 8 }}>
          <Btn variant="secondary" onClick={onExit}>Back to agreements</Btn>
          <Btn variant="accent" onClick={onNewRun}><Icon.Plus /> Start a new run</Btn>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ReviewStep, SuccessStep, DiffCell });
