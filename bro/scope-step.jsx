// Step 1 — Select scope.
// Single page; work month chip at the top, agreement table below with
// inline filtering and three summary chips. Action-required rows are
// selectable but the Continue gate blocks them. Drop-in unchanged across
// every editing variant — the variations only swap Step 2.

import React from "react";

// Lazy lookups against window.X. Babel-standalone with multiple
// text/babel data-type="module" scripts may execute their bodies out
// of document order, so we can't destructure at load time — by then
// the producers may not have assigned to window yet. These wrappers
// resolve at render time (when components are actually called), by
// which point tryMount has waited for every window.* to be set.
const Icon = new Proxy({}, { get: (_, k) => window.Icon && window.Icon[k] });
const Btn = (...a) => window.Btn(...a);
const Checkbox = (...a) => window.Checkbox(...a);
const fmt = (...a) => window.fmt(...a);

function ScopeStep({ workMonth, selected, onSelected, onContinue, onCancel, onChangeMonth }) {
  const { AGREEMENTS, ACTION_MSGS } = window.BRO_DATA;
  const [query, setQuery] = React.useState('');
  const [unionFilter, setUnionFilter] = React.useState('All');
  const [activeChip, setActiveChip] = React.useState('in-scope');

  const filtered = AGREEMENTS.filter((a) => {
    if (query && !a.name.toLowerCase().includes(query.toLowerCase()) && !a.union.toLowerCase().includes(query.toLowerCase())) return false;
    if (unionFilter !== 'All' && a.union !== unionFilter) return false;
    return true;
  });

  const visible = activeChip === 'action'
    ? filtered.filter((a) => selected.has(a.id) && a.action)
    : activeChip === 'selected'
    ? filtered.filter((a) => selected.has(a.id))
    : filtered;

  const inScopeCount = AGREEMENTS.length;
  const selectedCount = AGREEMENTS.filter((a) => selected.has(a.id)).length;
  const actionCount = AGREEMENTS.filter((a) => selected.has(a.id) && a.action).length;
  const canContinue = selectedCount > 0 && actionCount === 0;

  const toggle = (id) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    onSelected(next);
  };
  const toggleAll = () => {
    const allVisibleSelected = visible.every((a) => selected.has(a.id));
    const next = new Set(selected);
    visible.forEach((a) => {
      if (allVisibleSelected) next.delete(a.id);
      else next.add(a.id);
    });
    onSelected(next);
  };
  const allChecked = visible.length > 0 && visible.every((a) => selected.has(a.id));
  const someChecked = visible.some((a) => selected.has(a.id));

  const unions = ['All', ...Array.from(new Set(AGREEMENTS.map((a) => a.union)))];

  return (
    <div className="bro-flex-col bro-grow" style={{ gap: 16 }}>
      {/* Work-month chip */}
      <div className="bro-card bro-card-pad bro-row" style={{ justifyContent: 'space-between' }}>
        <div className="bro-row" style={{ gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--epr-accent-100)', color: 'var(--epr-accent-900)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon.Calendar size={18} />
          </div>
          <div>
            <div style={{ font: 'var(--epr-font-ui-xs)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--epr-text-tertiary)', fontWeight: 700 }}>Work Month</div>
            <div style={{ font: 'var(--epr-font-heading-sm)', color: 'var(--epr-text-heading)' }}>{workMonth}</div>
          </div>
        </div>
        <div className="bro-row" style={{ gap: 8 }}>
          <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-tertiary)' }}>Editable window: May 2026 – Nov 2026</div>
          <Btn variant="quiet" size="sm" onClick={onChangeMonth}>Change</Btn>
        </div>
      </div>

      {/* Count chips */}
      <div className="bro-counts">
        <div className={`bro-count-card ${activeChip === 'in-scope' ? 'active' : ''}`} onClick={() => setActiveChip('in-scope')}>
          <div className="bro-count-value">{inScopeCount}</div>
          <div className="bro-count-label">Agreements in scope</div>
        </div>
        <div className={`bro-count-card ${activeChip === 'selected' ? 'active' : ''}`} onClick={() => setActiveChip('selected')}>
          <div className="bro-count-value">{selectedCount}</div>
          <div className="bro-count-label">Selected for update</div>
        </div>
        <div className={`bro-count-card ${activeChip === 'action' ? 'active' : ''} ${actionCount > 0 ? 'tone-warning' : ''}`} onClick={() => setActiveChip('action')}>
          <div className="bro-count-value">{actionCount}</div>
          <div className="bro-count-label">Action required</div>
        </div>
      </div>

      {/* Agreement table */}
      <div className="bro-card bro-grow bro-flex-col" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--epr-border-subtle)' }}>
          <div className="bro-row" style={{ justifyContent: 'space-between' }}>
            <div>
              <div style={{ font: 'var(--epr-font-heading-xs)', color: 'var(--epr-text-heading)' }}>Select agreements</div>
              <div style={{ font: 'var(--epr-font-ui-sm)', color: 'var(--epr-text-tertiary)', marginTop: 2 }}>
                Items flagged action required must be resolved before continuing. Toggle the warning chip above to focus on them.
              </div>
            </div>
            <div className="bro-row" style={{ gap: 8 }}>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--epr-text-tertiary)' }}><Icon.Search /></span>
                <input className="bro-input" style={{ paddingLeft: 28, width: 220 }} placeholder="Search agreement, union…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <select className="bro-input" style={{ width: 160 }} value={unionFilter} onChange={(e) => setUnionFilter(e.target.value)}>
                {unions.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="bro-grow" style={{ overflow: 'auto' }}>
          <table className="bro-table">
            <colgroup>
              <col style={{ width: 36 }} />
              <col style={{ width: '32%' }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 150 }} />
              <col style={{ width: '32%' }} />
            </colgroup>
            <thead>
              <tr>
                <th><Checkbox checked={allChecked} indeterminate={!allChecked && someChecked} onChange={toggleAll} ariaLabel="Select all visible" /></th>
                <th>Agreement</th>
                <th>Union</th>
                <th>Agreement start</th>
                <th>Rate schedule</th>
                <th>Action required</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => {
                const isSel = selected.has(a.id);
                const hasAction = !!a.action;
                return (
                  <tr key={a.id} className={`${isSel ? 'selected' : ''} ${hasAction && isSel ? 'action-required' : ''}`} onClick={() => toggle(a.id)} style={{ cursor: 'pointer' }}>
                    <td><Checkbox checked={isSel} onChange={() => toggle(a.id)} ariaLabel={`Select ${a.name}`} /></td>
                    <td style={{ fontWeight: 600 }} title={a.name}>{a.name}</td>
                    <td>{a.union}</td>
                    <td>{a.agreementStart}</td>
                    <td>
                      <div style={{ font: 'var(--epr-font-ui-xs)', lineHeight: 1.3 }}>
                        <div><span style={{ color: 'var(--epr-text-tertiary)' }}>S:</span> {a.rsStart}</div>
                        <div><span style={{ color: 'var(--epr-text-tertiary)' }}>E:</span> {a.rsEnd || <em style={{ color: 'var(--epr-text-tertiary)' }}>None</em>}</div>
                      </div>
                    </td>
                    <td>
                      {hasAction ? (
                        <div className="bro-row" style={{ gap: 6 }}>
                          <span style={{ color: 'var(--epr-notice-900)', flexShrink: 0 }}><Icon.Warning /></span>
                          <span style={{ font: 'var(--epr-font-ui-xs)', color: 'var(--epr-notice-900)', whiteSpace: 'normal' }}>{ACTION_MSGS[a.action]}</span>
                        </div>
                      ) : <span style={{ color: 'var(--epr-text-tertiary)' }}>—</span>}
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--epr-text-tertiary)' }}>No agreements match.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="bro-row" style={{ justifyContent: 'space-between' }}>
        <Btn variant="quiet" onClick={onCancel}>Cancel</Btn>
        <div className="bro-row" style={{ gap: 12 }}>
          {actionCount > 0 ? (
            <span className="bro-row" style={{ gap: 6, color: 'var(--epr-notice-900)', font: 'var(--epr-font-ui-sm)' }}>
              <Icon.Warning />
              Resolve {actionCount} item{actionCount === 1 ? '' : 's'} flagged action required before continuing.
            </span>
          ) : selectedCount > 0 ? (
            <span style={{ color: 'var(--epr-text-secondary)', font: 'var(--epr-font-ui-sm)' }}>{selectedCount} agreement{selectedCount === 1 ? '' : 's'} selected</span>
          ) : null}
          <Btn variant="accent" onClick={onContinue} disabled={!canContinue}>
            Continue to rates <Icon.ArrowRight />
          </Btn>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ScopeStep });
